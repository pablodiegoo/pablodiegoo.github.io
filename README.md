# pablodiegoo.github.io (Casca de Redirecionamento Canônico)

Este repositório opera exclusivamente como a Casca de Redirecionamento Canônico 1:1 para [https://pablodiego.me/](https://pablodiego.me/), hospedado em Astro 7 SSG na Hostinger.

Todas as rotas canônicas (PT-BR e EN), fichas de projetos, estudos, posts nativos e aliases legados redirecionam para o domínio próprio com `<link rel="canonical">`, `meta refresh` imediato e `window.location.replace`, preservando rastreamento aberto no `robots.txt` (`Sitemap: https://pablodiego.me/sitemap.xml`) e sem diretiva `noindex`.

Os arquivos deste repositório são gerados automaticamente a partir do monorepo `Portifolio` via:

```bash
python3 -m ssot.compiler --target redirect-shell
```
