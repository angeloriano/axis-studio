# Política de Segurança & Governança — Axis Studio Comunicação

Este repositório contém o portal oficial da **Axis Studio Comunicação** (Arcoverde — PE), construído em arquitetura estática segura (**Vite + Three.js + Blender GLB**).

## Práticas de Segurança Adotadas

1. **Arquitetura Estática Sem Superfície de Banco/Backend Exposta**
   - O site não processa formulários em servidor próprio, não armazena credenciais no cliente e não coleta cookies de rastreamento ou analytics de terceiros.
2. **Content Security Policy (CSP) & Meta Hardening**
   - Definida em `src/index.html` via `<meta http-equiv="Content-Security-Policy">`:
     - `script-src 'self'` (bloqueia scripts inline não autorizados e execuções remotas arbitrárias);
     - `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`;
     - `<meta name="referrer" content="strict-origin-when-cross-origin" />`.
3. **Sanitização e Validação de URLs / Assets no Runtime**
   - Todos os links dinâmicos do Lightbox e da Lupa Óptica passam por `sanitizeExternalUrl()` (allowlist estrita `https:` para `wa.me`, `www.instagram.com`, `instagram.com`) e `sanitizeAssetPath()` em `src/js/main.js`.
   - Links externos utilizam `rel="noopener noreferrer"` contra *reverse tabnabbing*.
4. **Resiliência WebGL**
   - Listeners para `webglcontextlost` e `webglcontextrestored` em `src/js/scrollSync.js` garantem fallback automático para imagens DOM nativas sem travamentos.
5. **Privacidade e LGPD (Lei nº 13.709/2018)**
   - Contato comercial ocorre exclusivamente por redirecionamento voluntário para o WhatsApp oficial da Axis Studio.
6. **Governança de Dependências & CI/CD**
   - Auditoria via `npm audit` com **0 vulnerabilidades conhecidas** no release inicial.
   - Workflow de deploy no GitHub Pages (`.github/workflows/deploy.yml`) configurado com princípio do menor privilégio (`permissions: contents: read, pages: write, id-token: write`) e actions oficiais versionadas (`v4` / `v3`).

## Cabeçalhos HTTP Adicionais Recomendados (Proxy / CDN Customizado)

Caso venha a hospedar atrás de CDN própria (Cloudflare, Nginx, Vercel), recomenda-se complementar os cabeçalhos HTTP na camada de borda com:
- `Strict-Transport-Security: max-age=31536000; includeSubDomains`
- `X-Frame-Options: DENY` e `Content-Security-Policy: frame-ancestors 'none'`
- `X-Content-Type-Options: nosniff`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`

## Reportar Vulnerabilidades

Para reportar falhas de segurança de forma responsável, entre em contato diretamente com a direção técnica pelos canais oficiais da **Axis Studio Comunicação** ou abra um Security Advisory privado no GitHub.
