# Gerenciador-de-Fichas-V2.0

Grimório Digital - Gerenciador de Fichas de RPG
## **1. Descrição do Projeto**
O Grimório Digital é uma Aplicação Web Client-Side desenvolvida para gerenciar fichas de personagens de múltiplos sistemas de RPG de Mesa (D&D 5e, Tormenta20, Ordem Paranormal e Call of Cthulhu). O projeto funciona como uma biblioteca digital onde o usuário pode criar, visualizar, editar e armazenar suas fichas localmente, com suporte a upload de PDFs e geração de avatares.
## **2. Funcionalidades Principais**
Multissistema: Suporte visual e estrutural para diferentes regras (D&D, T20, Ordem, CoC).
Gestão de Fichas: Criação, edição, visualização e exclusão de personagens.
Armazenamento Local: Todos os dados (incluindo PDFs e imagens) são salvos no localStorage do navegador.
Visualizador de PDF: Leitor de PDF embutido (via iframe e File API) para consulta rápida da ficha original.
Ficha de Dados Vivos: Painel lateral editável para controle de HP, Mana/Sanidade, Inventário e Notas.
Avatares Dinâmicos: Geração automática de avatares temáticos via DiceBear API ou upload de imagem própria.
Modo Claro/Escuro: Alternância de tema mantendo a identidade visual de cada sistema.
## **3. Checklist de Requisitos Técnicos**
Conforme solicitado na rubrica do Projeto Integrador:
[x] Estruturas básicas: Uso extensivo de condicionais (if/else), laços (via métodos de array) e funções modulares.
[x] Objetos e Arrays: O estado global state gerencia um array de objetos characters e um objeto de configuração systemsConfig.
[x] Métodos de Array:
map(): Para renderizar os cards de personagens e opções de select.
filter(): Para segregar personagens por sistema e deletar itens.
reduce(): Para contar o número de fichas por sistema no Hub inicial.
find(): Para localizar um personagem específico pelo ID.
[x] Arrow Functions: Utilizadas em callbacks de promises e métodos de array.
[x] Manipulação do DOM: Renderização dinâmica de HTML (innerHTML), manipulação de classes CSS (classList) e leitura de formulários.
[x] Assíncrono (Fetch/Ajax):
Requisição fetch ao arquivo data/systems.json para carregar as configurações iniciais do sistema.
Uso da API pública DiceBear para gerar URLs de imagens dinamicamente.
[x] Promises & Async/Await:
async/await utilizado na função init() e no processamento de formulários.
Promises explícitas no utilitário readFileAsDataURL para leitura de arquivos.
Tratamento de erros com try/catch.
[x] APIs HTML5:
Web Storage (LocalStorage): Persistência de dados.
File API: Leitura e conversão de arquivos PDF e Imagens para Base64.
## **4. Tecnologias Utilizadas**
HTML5: Estrutura semântica.
CSS3: Estilização customizada e animações.
Tailwind CSS (CDN): Framework utilitário para layout responsivo e Dark Mode.
JavaScript (ES6+): Lógica da aplicação (Vanilla JS).
FontAwesome: Ícones.
## **5. Como Executar o Projeto**
Como é uma aplicação Client-Side pura (sem backend Node/PHP), não requer instalação complexa.
Baixe os arquivos do projeto.
Garanta que a seguinte estrutura de pastas exista:
/projeto
  |-- index.html
  |-- style.css
  |-- script.js
  |-- /data
       |-- systems.json


Importante: Devido à política de segurança CORS dos navegadores para requisições fetch locais, você não pode abrir o arquivo clicando duas vezes no index.html.
Utilize uma extensão como Live Server (VS Code) ou rode um servidor local simples (Python/Node).
Com VS Code: Clique com botão direito no index.html -> "Open with Live Server".
## **6. Autores**
Desenvolvido por Gabriel Henrique Gehlen dos Santos para a disciplina de Introdução à Programação Web.
## **7. Uso de Inteligência Artificial**
Este projeto utilizou ferramentas de IA Generativa (Gemini) como auxiliar no desenvolvimento, conforme permitido pelas diretrizes de integridade acadêmica. A IA foi utilizada para:
Geração de Código Boilerplate: Criação da estrutura inicial HTML/CSS e configuração do Tailwind.
Depuração (Debugging): Auxílio na identificação e correção de erros de lógica no JavaScript (ex: correções no fluxo de eventos do modal).
Refatoração: Otimização de funções para tornar o código mais limpo e modular.
Documentação: Auxílio na redação deste README e comentários explicativos no código.
Toda a lógica gerada foi revisada, testada e adaptada para atender especificamente aos requisitos do Projeto Integrador.
