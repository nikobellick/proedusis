CREATE OR REPLACE FUNCTION public.get_dashboard_summary(p_start date, p_end date, p_today date)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public, auth AS $$
WITH bounds AS (
 SELECT p_start AS start_date, p_end AS end_date, (p_start - (p_end - p_start) * interval '1 day')::date AS unused,
 (p_start - make_interval(months => greatest(1, (extract(year from age(p_end,p_start))::int * 12 + extract(month from age(p_end,p_start))::int))))::date AS prev_start
), ls AS (
 SELECT l.id, l.date, l.status, l.start_time, l.end_time,
 greatest(0, ((split_part(l.end_time, ':', 1)::numeric * 60 + split_part(l.end_time, ':', 2)::numeric) - (split_part(l.start_time, ':', 1)::numeric * 60 + split_part(l.start_time, ':', 2)::numeric)) / 60) AS hours,
 l.hourly_rate, CASE WHEN l.include_transport THEN l.transport_fee ELSE 0 END AS transport
 FROM public.lessons l WHERE l.user_id = auth.uid()
), valued AS (SELECT *, hours * hourly_rate + transport AS amount FROM ls),
periods AS (SELECT 'current' AS key, p_start AS lo, p_end AS hi UNION ALL SELECT 'previous', prev_start, p_start FROM bounds),
metrics AS (
 SELECT p.key, jsonb_build_object(
 'activeStudents', (SELECT count(*) FROM public.students s LEFT JOIN public.classes c ON c.id=s.class_id AND c.user_id=auth.uid() WHERE s.user_id=auth.uid() AND s.created_at < p.hi::timestamp AT TIME ZONE 'America/Sao_Paulo' AND NOT coalesce(c.completed, false)),
 'revenue', coalesce(sum(v.amount) FILTER (WHERE v.status='paid'),0),
 'lessons', count(v.id), 'hours', coalesce(sum(v.hours),0),
 'pending', coalesce(sum(v.amount) FILTER (WHERE v.status='pending'),0),
 'ticket', coalesce(avg(v.amount),0)) AS value
 FROM periods p LEFT JOIN valued v ON v.date >= p.lo AND v.date < p.hi GROUP BY p.key,p.hi
), months AS (
 SELECT d::date AS d FROM generate_series((p_end - interval '6 months')::timestamp,(p_end - interval '1 month')::timestamp, interval '1 month') d
), monthly AS (
 SELECT m.d, coalesce(sum(v.amount) FILTER (WHERE v.status='paid'),0) AS value
 FROM months m LEFT JOIN valued v ON v.date >= m.d AND v.date < m.d + interval '1 month' AND v.date >= p_start AND v.date < p_end GROUP BY m.d
), weeks AS (
 SELECT d::date AS d FROM generate_series(date_trunc('week',least(p_end-1,p_today)::timestamp) - interval '7 weeks',date_trunc('week',least(p_end-1,p_today)::timestamp),interval '1 week') d
), weekly AS (
 SELECT w.d, count(v.id) AS value FROM weeks w LEFT JOIN valued v ON v.date >= w.d AND v.date < w.d + interval '1 week' AND v.date >= p_start AND v.date < p_end GROUP BY w.d
), student_stats AS (
 SELECT s.id, s.name, s.class_id,
 (SELECT avg(g.value) FROM public.grades g WHERE g.user_id=auth.uid() AND g.student_id=s.id AND (g.date AT TIME ZONE 'America/Sao_Paulo')::date >= p_start AND (g.date AT TIME ZONE 'America/Sao_Paulo')::date < p_end) AS grade,
 (SELECT avg(CASE WHEN a.present THEN 100.0 ELSE 0 END) FROM public.attendance a WHERE a.user_id=auth.uid() AND a.student_id=s.id AND a.date >= p_start AND a.date < p_end) AS attendance
 FROM public.students s WHERE s.user_id=auth.uid() AND s.created_at < p_end::timestamp AT TIME ZONE 'America/Sao_Paulo'
), attendance_by_class AS (
 SELECT c.id,c.name, avg(CASE WHEN a.present THEN 100.0 ELSE 0 END) AS value, count(a.id) AS records
 FROM public.classes c JOIN public.students s ON s.class_id=c.id AND s.user_id=auth.uid() JOIN public.attendance a ON a.student_id=s.id AND a.user_id=auth.uid() AND a.date>=p_start AND a.date<p_end
 WHERE c.user_id=auth.uid() GROUP BY c.id,c.name
), pending AS (
 SELECT * FROM valued WHERE status='pending' AND date>=p_start AND date<p_end
)
SELECT jsonb_build_object(
 'current',(SELECT value FROM metrics WHERE key='current'), 'previous',(SELECT value FROM metrics WHERE key='previous'),
 'monthly',coalesce((SELECT jsonb_agg(jsonb_build_object('date',d,'value',value) ORDER BY d) FROM monthly),'[]'::jsonb),
 'weekly',coalesce((SELECT jsonb_agg(jsonb_build_object('date',d,'value',value) ORDER BY d) FROM weekly),'[]'::jsonb),
 'outcomes',jsonb_build_array(
 jsonb_build_object('name','Aprovados','value',(SELECT count(*) FROM student_stats WHERE grade>=60)),
 jsonb_build_object('name','Em recuperação','value',(SELECT count(*) FROM student_stats WHERE grade<60)),
 jsonb_build_object('name','Sem nota','value',(SELECT count(*) FROM student_stats WHERE grade IS NULL))),
 'classRevenue','[]'::jsonb,
 'attendance',coalesce((SELECT jsonb_agg(jsonb_build_object('id',id,'name',name,'value',value,'records',records) ORDER BY name) FROM attendance_by_class),'[]'::jsonb),
 'pending',coalesce((SELECT jsonb_agg(jsonb_build_object('id',id,'date',date,'value',amount,'startTime',start_time,'endTime',end_time) ORDER BY date,id) FROM (SELECT * FROM pending ORDER BY date,id LIMIT 8) q),'[]'::jsonb),
 'pendingCount',(SELECT count(*) FROM pending),
 'alerts',jsonb_build_object(
 'lowGrades',coalesce((SELECT jsonb_agg(jsonb_build_object('id',id,'name',name,'value',grade) ORDER BY grade,id) FROM (SELECT * FROM student_stats WHERE grade<60 ORDER BY grade,id LIMIT 5) q),'[]'::jsonb),
 'lowGradesCount',(SELECT count(*) FROM student_stats WHERE grade<60),
 'lowAttendance',coalesce((SELECT jsonb_agg(jsonb_build_object('id',id,'name',name,'value',attendance) ORDER BY attendance,id) FROM (SELECT * FROM student_stats WHERE attendance<75 ORDER BY attendance,id LIMIT 5) q),'[]'::jsonb),
 'lowAttendanceCount',(SELECT count(*) FROM student_stats WHERE attendance<75),
 'overdueCount',(SELECT count(*) FROM pending WHERE date<p_today-7),
 'overdueValue',coalesce((SELECT sum(amount) FROM pending WHERE date<p_today-7),0)),
 'activeClasses',(SELECT count(*) FROM public.classes WHERE user_id=auth.uid() AND NOT completed),
 'completedClasses',(SELECT count(*) FROM public.classes WHERE user_id=auth.uid() AND completed)
);
$$;
REVOKE ALL ON FUNCTION public.get_dashboard_summary(date,date,date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_dashboard_summary(date,date,date) TO authenticated;
COMMENT ON FUNCTION public.get_dashboard_summary(date,date,date) IS 'Read-only owner-scoped dashboard aggregates; never modifies application records. Revenue by lesson date for paid lessons; average ticket includes transport and all lessons. Class revenue unavailable because lessons have no class relation.';