# Axis Studio Comunicação — Portal 3D Interativo

Site editorial interativo da **Axis Studio Comunicação** (`@axisstudiocomunicacao`, Arcoverde — PE), sob direção criativa de **Félix Limonge** (`@limonge_lima`).

## Destaques Técnicos & Visuais

- **Mesa de Trabalho 3D em Tempo Real (Blender + Three.js):** Câmera fotográfica/cinema full-frame com lente prime 50mm f/1.4 (íris de 9 lâminas, elementos ópticos duplos, anéis serrilhados), caderneta artesanal de couro com fita elástica e marcador, lápis sextavado com virola de latão e o medalhão oficial Axis sobre mesa de nogueira e tapete de couro pespontado (`public/models/axis-studio-rig.glb`).
- **WebGL Scroll Sync Unificado:** Motor em canvas único (`src/js/scrollSync.js`) sincronizado quadro a quadro com o layout DOM sem *scroll-jacking*, com shaders GLSL customizados (`Cinema Gold`, `Velocity Sync`, `Editorial P&B`).
- **Inspeção Óptica 2.2× & Lightbox:** Explorador de nitidez e perfis de cor do estúdio, além de índice de produções com preview flutuante.
- **Governança, Privacidade (LGPD) & Segurança:** CSP restrita (`script-src 'self'`), sanitização explícita de URLs externas e assets, zero cookies rastreadores, fallback WebGL e CI/CD GitHub Pages com permissões mínimas.

## Desenvolvimento Local

```bash
npm install
npm run dev
```

Build de produção (saída em `dist/`):

```bash
npm run build
npm run preview
```

## Publicação Automática (GitHub Pages)

O repositório inclui `.github/workflows/deploy.yml`, que compila automaticamente o pacote estático (`vite build` com `base: './'`) e publica no GitHub Pages a cada push na branch `main`.
