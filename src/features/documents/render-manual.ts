import DOMPurify from 'dompurify'
import hljs from 'highlight.js/lib/core'
import bash from 'highlight.js/lib/languages/bash'
import css from 'highlight.js/lib/languages/css'
import javascript from 'highlight.js/lib/languages/javascript'
import json from 'highlight.js/lib/languages/json'
import markdown from 'highlight.js/lib/languages/markdown'
import typescript from 'highlight.js/lib/languages/typescript'
import xml from 'highlight.js/lib/languages/xml'
import yaml from 'highlight.js/lib/languages/yaml'
import { Marked, Renderer } from 'marked'
import { manualAssetUrl } from './manual-content'
import { expandAdmonitions, extractHeadings, guideHrefFrom, normalizeRelativePath } from './manual-text'

hljs.registerLanguage('typescript', typescript)
hljs.registerLanguage('ts', typescript)
hljs.registerLanguage('javascript', javascript)
hljs.registerLanguage('js', javascript)
hljs.registerLanguage('bash', bash)
hljs.registerLanguage('shell', bash)
hljs.registerLanguage('json', json)
hljs.registerLanguage('xml', xml)
hljs.registerLanguage('html', xml)
hljs.registerLanguage('css', css)
hljs.registerLanguage('markdown', markdown)
hljs.registerLanguage('md', markdown)
hljs.registerLanguage('yaml', yaml)
hljs.registerLanguage('yml', yaml)

function escapeHtml(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

function escapeAttr(value: string): string {
  return escapeHtml(value).replaceAll('"', '&quot;')
}

export function renderManual(markdown: string, pagePath: string): string {
  const headings = extractHeadings(markdown)
  let cursor = 0
  const renderer = new Renderer()
  renderer.heading = function ({ tokens, depth }) {
    const planned = headings[cursor]
    cursor += 1
    const id = planned?.level === depth ? planned.id : `section-${cursor}`
    const inner = this.parser.parseInline(tokens)
    return `<h${depth} id="${escapeAttr(id)}">${inner}</h${depth}>\n`
  }
  renderer.link = function ({ href, title, tokens }) {
    const rewritten = guideHrefFrom(pagePath, href)
    const url = rewritten ?? href
    const internal = url.startsWith('/') || url.startsWith('#')
    const inner = this.parser.parseInline(tokens)
    const titleAttr = title ? ` title="${escapeAttr(title)}"` : ''
    const external = internal ? '' : ' target="_blank" rel="noreferrer"'
    return `<a href="${escapeAttr(url)}"${titleAttr}${external}>${inner}</a>`
  }
  renderer.image = function ({ href, title, text }) {
    const assetPath = normalizeRelativePath(pagePath, href)
    const url = manualAssetUrl(assetPath) ?? href
    const titleAttr = title ? ` title="${escapeAttr(title)}"` : ''
    return `<img src="${escapeAttr(url)}" alt="${escapeAttr(text)}"${titleAttr} />`
  }
  renderer.code = function ({ text, lang }) {
    if (lang === 'mermaid') {
      return `<div class="mermaid">${escapeHtml(text)}</div>\n`
    }
    const language = lang && hljs.getLanguage(lang) ? lang : undefined
    const code = language ? hljs.highlight(text, { language }).value : escapeHtml(text)
    const label = escapeAttr(language ?? 'text')
    return `<pre data-language="${label}"><code class="hljs">${code}</code></pre>\n`
  }

  const marked = new Marked({ gfm: true, renderer })
  const parsed = marked.parse(expandAdmonitions(markdown))
  const html = typeof parsed === 'string' ? parsed : ''
  return DOMPurify.sanitize(html, {
    ADD_ATTR: ['target', 'rel', 'class', 'id', 'data-language'],
  })
}
