# Requirements — MarkNotes

**Version:** v1
**Last updated:** 2026-04-24

---

## v1 Requirements

### Editor & Preview (EDITOR)

- [ ] **EDITOR-01**: Usuário pode escrever markdown com syntax highlighting em tempo real no editor (CodeMirror 6 + @codemirror/lang-markdown)
- [ ] **EDITOR-02**: Layout split-pane com separador arrastável — editor à esquerda, preview à direita
- [ ] **EDITOR-03**: Preview renderiza markdown em tempo real com debounce de 250ms
- [ ] **EDITOR-04**: Preview renderiza corretamente: títulos, listas, negrito, itálico, links, imagens, code blocks com syntax highlight por linguagem, tabelas GFM
- [ ] **EDITOR-05**: Usuário pode alternar entre três modos de visualização: editor-only, preview-only, split
- [ ] **EDITOR-06**: Atalhos de teclado funcionam no editor: Ctrl+B (negrito), Ctrl+I (itálico), Ctrl+K (link), Tab para indentar listas

### Note Management (NOTES)

- [x] **NOTES-01
**: Usuário pode criar novas notas em branco
- [x] **NOTES-02
**: Usuário pode renomear notas pelo título
- [x] **NOTES-03
**: Usuário pode excluir notas (com confirmação)
- [x] **NOTES-04
**: Notas são salvas automaticamente no localStorage com debounce de 1.5s; flush obrigatório ao navegar para outra nota
- [x] **NOTES-05
**: Lista de notas na sidebar ordenada por última modificação, exibindo título e snippet de conteúdo
- [x] **NOTES-06
**: Notas e toda a organização persistem entre reloads e fechamento do browser (localStorage)

### Organization (ORG)

- [ ] **ORG-01**: Usuário pode criar pastas com hierarquia (subpastas) exibidas em árvore collapsível na sidebar
- [ ] **ORG-02**: Usuário pode atribuir uma nota a uma pasta e filtrar a lista de notas pela pasta selecionada
- [ ] **ORG-03**: Usuário pode criar tags com nome e cor, atribuindo múltiplas tags por nota (relação muitos-para-muitos)
- [ ] **ORG-04**: Usuário pode filtrar notas por tag; filtros de pasta e tag funcionam combinados

### Search (SEARCH)

- [ ] **SEARCH-01**: Usuário pode buscar notas por título e conteúdo com resultado instantâneo (sem backend)
- [ ] **SEARCH-02**: Busca pode ser combinada com filtros de pasta e tag ativos simultaneamente

### UX & Interface (UX)

- [ ] **UX-01**: Toggle dark/light theme com persistência no localStorage
- [ ] **UX-02**: Status bar exibe contagem de palavras e caracteres do documento atual
- [ ] **UX-03**: Scroll do editor e do preview se sincronizam ao rolar qualquer um dos painéis

---

## v2 Requirements (Deferred)

- Export para arquivo .md (download)
- Export para PDF
- Import de arquivo .md
- Modo focus/distraction-free
- Pinning de notas
- Ordenação customizada da lista
- Modal de atalhos de teclado (Ctrl+?)
- Metadata display (datas de criação/modificação)
- Migração para IndexedDB quando localStorage não for suficiente

---

## Out of Scope

- **Import/export em v1** — simplificar escopo inicial; localStorage já serve o propósito
- **Autenticação / multi-usuário** — uso pessoal; sem backend
- **Cloud sync / real-time collaboration** — requer backend, fora do escopo
- **WYSIWYG inline (Typora-style)** — arquitetura completamente diferente; não solicitado
- **LaTeX/KaTeX** — não solicitado; aumentaria bundle significativamente
- **Mermaid diagrams** — não solicitado; bundle overhead alto
- **Plugin/extension system** — prematuro para v1
- **Graph view / backlinks** — paradigma PKM, não notepad
- **App mobile nativo / desktop (Electron/Tauri)** — web apenas

---

## Traceability

_Preenchido pelo roadmapper — mapeamento de requisitos → fases_

| REQ-ID | Phase | Status |
|--------|-------|--------|
| NOTES-01 | Phase 1 | Pending |
| NOTES-02 | Phase 1 | Pending |
| NOTES-03 | Phase 1 | Pending |
| NOTES-04 | Phase 1 | Pending |
| NOTES-05 | Phase 1 | Pending |
| NOTES-06 | Phase 1 | Pending |
| EDITOR-01 | Phase 2 | Pending |
| EDITOR-02 | Phase 2 | Pending |
| EDITOR-03 | Phase 2 | Pending |
| EDITOR-04 | Phase 2 | Pending |
| EDITOR-05 | Phase 2 | Pending |
| EDITOR-06 | Phase 2 | Pending |
| ORG-01 | Phase 3 | Pending |
| ORG-02 | Phase 3 | Pending |
| ORG-03 | Phase 3 | Pending |
| ORG-04 | Phase 3 | Pending |
| SEARCH-01 | Phase 3 | Pending |
| SEARCH-02 | Phase 3 | Pending |
| UX-01 | Phase 4 | Pending |
| UX-02 | Phase 4 | Pending |
| UX-03 | Phase 4 | Pending |
