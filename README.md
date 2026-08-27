# EduMaster Pro

Crie uma aplicação web responsiva e completa chamada "EduMaster Pro", um sistema de gestão voltado para professores particulares. A aplicação deve funcionar como um SPA (Single Page Application) moderno, com navegação fluida via sidebar lateral.

DESIGN SYSTEM E ESTÉTICA (MUITO IMPORTANTE):

A estética deve ser ultra-premium, "WOW", no estilo Modern Dark Mode / Glassmorphism.

- Cores: Fundo escuro profundo (ex: #0F172A). Use um sistema de cores vibrantes para sotaques (Roxo primário #6C5CE7, Ciano #00CEC9, Verde #00b894, Vermelho #d63031, Amarelo #fdcb6e).

- Componentes: Cartões com efeito "Glass" (fundo semi-transparente, bordas finas claras, blur de fundo).

- Interações: Adicione micro-interações, "glow" ao passar o mouse, e animações de entrada nos cards (stagger).

- Tipografia: Inter ou Outfit, limpa e moderna.

BANCO DE DADOS E ENTIDADES LÓGICAS:

O sistema deve gerenciar o seguinte estado:

1. Turmas (Classes): Nome, Disciplina, Horário, Sala, e Cor (escolhida via color picker para dar identidade visual).

2. Alunos (Students): Nome, E-mail, Telefone, Turma (Relação com Turma), Notas, Presenças.

3. Presença (Attendance): Data, Status (Presente, Ausente, Falta Justificada).

4. Notas (Grades): Título, Nota (0 a 10), Data.

5. Financeiro (Lessons): Data, Hora Início, Hora Término, Inclui Gasolina (Boolean), Status (Pendente ou Pago).

6. Configurações: Valor/Hora padrão, Valor Gasolina padrão.

PÁGINAS E REQUISITOS:

1. Dashboard:

- 4 Cards de métricas no topo com ícones (Alunos Cadastrados, Turmas Ativas, Horas no Mês, Receita no Mês).

- Animação de contagem ao carregar os números.

- Uma lista de "Aulas Recentes" e um resumo financeiro simplificado ao lado.

2. Alunos (Students):

- Um Header com campo de busca e um botão de "Alternar Visualização" (Cards ou Tabela), e botão "Novo Aluno".

- Na visualização de Cards: Cada aluno exibe um Avatar (gradiente baseado na cor de sua turma), nome, contato, porcentagem geral de Presença e a Média das Notas.

- Inclua dois botões de "Quick Action" direto no card do aluno: um verde para Registrar Presença rápido e um amarelo para Lançar Nota rápido, além dos botões Editar/Excluir.

- Perfil do Aluno (Ao clicar no aluno): Um header no topo com um banner em gradiente, foto. Abaixo, duas abas: "Presença" e "Notas". Use gráficos circulares (Circular Progress Bars) para mostrar a frequência (em %) e a média (0-10) de forma altamente visual.

3. Turmas (Classes):

- Grid de cards coloridos. O card mostra o ícone, o nome da turma e detalhes (horário, sala) com ícones.

- Formulário para criar turma permite escolher uma paleta de 8 cores pré-definidas (bolinhas coloridas selecionáveis).

4. Financeiro (Controle Financeiro):

- Dois banners grandes em cima: "Total Recebido" (Azul) e "Total Pendente" (Vermelho).

- Um formulário integrado (inline) na própria página de "Registro Rápido de Aula". Ele deve conter: Dia da Aula, Hora Início (time), Hora Término (time), Valor/Hora (number). Logo abaixo, um Checkbox "Incluir Auxílio Transporte (+ R$ X)".

- Lógica de Cálculo no Front-end: Ao alterar a hora de início/término, a aplicação calcula automaticamente a duração e multiplica pelo Valor/Hora, somando o transporte. Exibe o "Valor Previsto" em tempo real antes de salvar.

- Tabela de Histórico: Mostra DATA, HORÁRIO (ex: 19:00 às 21:30), VALOR, STATUS (Pendente/Pago) e Ações.

- Se o status for "Pendente", exiba um botão verde "Receber Pago". Clicando nele, o status muda para "Pago" e a receita é transferida de "Total Pendente" para "Total Recebido".

REGRAS DE UX:

Não use modais genéricos feios. Use overlays escuros com modais flutuantes estilo glassmorphism. Todos os botões primários devem ter pequenos efeitos de sombra colorida (glow) para parecerem modernos. Use ícones do Lucide Icons ou Material Symbols Rounded. O comportamento deve ser de uma UI responsiva que atualiza todas as porcentagens e cálculos em tempo real sem recarregar a página.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://proedusis.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/e3a5f5ac-cc47-4105-98d2-cdf25b13a150).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
