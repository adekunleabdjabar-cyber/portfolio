import { api } from '/js/services/api.js';
import { h, clear } from '/js/utils.js';
import { toast, field, input, textarea, checkbox, tagInput, pageHeader, errorList } from '../ui.js';

export async function render(root) {
  const s = await api.settings();
  const seo = s.seo || {};
  const siteName = input({ value: s.siteName, maxlength: 80 });
  const initials = input({ value: s.initials, maxlength: 4 });
  const planned = checkbox('Show "Planned" projects publicly', s.showPlannedProjects, 'Off by default so unfinished ideas are not shown.');
  const archived = checkbox('Show "Archived" projects publicly', s.showArchivedProjects);
  const seoTitle = input({ value: seo.title, maxlength: 70 });
  const seoDesc = textarea({ rows: 3, maxlength: 170 }); seoDesc.value = seo.description || '';
  const keywords = tagInput(seo.keywords, 'Add keyword, press Enter');
  const og = input({ value: seo.ogImage, placeholder: 'https://… or /uploads/… (1200×630 recommended)' });

  const err = h('div', { class: 'form-error', role: 'alert', hidden: true });
  const btn = h('button', { class: 'btn btn--primary', type: 'submit', text: 'Save settings' });
  const form = h('form', { novalidate: true, onsubmit: async (e) => {
    e.preventDefault(); err.hidden = true; btn.disabled = true;
    try {
      await api.updateSettings({
        siteName: siteName.value, initials: initials.value, showPlannedProjects: planned.get(), showArchivedProjects: archived.get(),
        seo: { title: seoTitle.value, description: seoDesc.value, keywords: keywords.get(), ogImage: og.value.trim() },
      });
      toast('Settings saved');
    } catch (ex) { err.textContent = errorList(ex); err.hidden = false; } finally { btn.disabled = false; }
  } },
    err,
    h('div', { class: 'card fieldset' }, h('h2', { text: 'Branding' }), h('div', { class: 'form-grid two' },
      field('Website name', siteName), field('Logo initials', initials, 'Up to 4 characters, shown in the navigation bar.'))),
    h('div', { class: 'card fieldset' }, h('h2', { text: 'Project visibility' }), h('div', { class: 'form-grid' }, planned.el, archived.el,
      h('p', { class: 'hint', text: 'Only published projects are ever shown. Featured projects are chosen on each project or from the Projects list.' }))),
    h('div', { class: 'card fieldset' }, h('h2', { text: 'SEO and sharing' }), h('div', { class: 'form-grid' },
      field('Page title', seoTitle, 'Up to 70 characters.'), field('Meta description', seoDesc, 'Up to 170 characters.'),
      field('Keywords', keywords.el), field('Social sharing image URL', og))),
    h('div', { class: 'sticky-actions' }, btn));

  clear(root);
  root.append(pageHeader('Website settings'), form);
  return undefined;
}
