import { api } from '/js/services/api.js';
import { h, clear } from '/js/utils.js';
import { buildProjectView, openOverlay } from '/js/components/modal.js';
import { toast, field, input, textarea, select, checkbox, tagInput, imageUploader, lines, pageHeader, errorList } from '../ui.js';

const CATEGORIES = ['Full-Stack Development', 'Frontend Development', 'Backend Development', 'Desktop Applications', 'Business Applications', 'Other'];
const STATUSES = ['Completed', 'In Progress', 'Planned', 'Archived'];

export async function render(root, { id, navigate }) {
  const isNew = id === 'new';
  const p = isNew ? { category: 'Full-Stack Development', status: 'In Progress', technologies: [], features: [], screenshots: [] } : await api.adminProject(id);

  const title = input({ value: p.title || '', required: true, maxlength: 120 });
  const slug = input({ value: p.slug || '', maxlength: 140, placeholder: 'Generated from the title' });
  const short = textarea({ rows: 2, maxlength: 300, required: true }); short.value = p.shortDescription || '';
  const desc = textarea({ rows: 8, maxlength: 8000 }); desc.value = p.description || '';
  const category = select(CATEGORIES, p.category);
  const status = select(STATUSES, p.status);
  const date = input({ type: 'date', value: (p.projectDate || p.createdAt || '').slice(0, 10) });
  const github = input({ type: 'url', value: p.githubUrl || '', placeholder: 'https://github.com/you/repo' });
  const live = input({ type: 'url', value: p.liveUrl || '', placeholder: 'https://…' });
  const tech = tagInput(p.technologies, 'Add technology, press Enter');
  const features = textarea({ rows: 5, placeholder: 'One feature per line' }); features.value = (p.features || []).join('\n');
  const challenges = textarea({ rows: 4, maxlength: 4000 }); challenges.value = p.challenges || '';
  const lessons = textarea({ rows: 4, maxlength: 4000 }); lessons.value = p.lessonsLearned || '';
  const featured = checkbox('Featured project', p.featured, 'Shown first in the Featured section of the home page.');
  const published = checkbox('Published', p.published, 'Unpublished projects stay private drafts.');
  const thumb = imageUploader({ label: 'Thumbnail', value: p.thumbnail });
  const shots = imageUploader({ label: 'Screenshots', multiple: true, value: p.screenshots });

  const collect = () => ({
    title: title.value, ...(slug.value && !isNew ? { slug: slug.value } : {}),
    shortDescription: short.value, description: desc.value, category: category.value, status: status.value,
    projectDate: date.value || null, githubUrl: github.value.trim(), liveUrl: live.value.trim(),
    technologies: tech.get(), features: lines(features.value), challenges: challenges.value, lessonsLearned: lessons.value,
    featured: featured.get(), published: published.get(), thumbnail: thumb.get(), screenshots: shots.get(),
  });

  const preview = () => {
    const data = collect();
    if (!data.title.trim()) { toast('Add a title to preview.', 'err'); title.focus(); return; }
    openOverlay(buildProjectView({ ...data, createdAt: p.createdAt || new Date().toISOString() }), {
      banner: h('p', { class: 'preview-banner', text: 'Preview only. This is how the project will look on your site. Nothing has been saved or published.' }),
    });
  };

  let saved = false;
  const saveBtn = h('button', { class: 'btn btn--primary', type: 'submit', text: isNew ? 'Create project' : 'Save changes' });
  const errBox = h('div', { class: 'form-error', role: 'alert', hidden: true });

  const form = h('form', { novalidate: true, onsubmit: async (e) => {
    e.preventDefault(); errBox.hidden = true;
    if (!title.value.trim() || !short.value.trim()) { errBox.textContent = 'Title and short description are required.'; errBox.hidden = false; (title.value.trim() ? short : title).focus(); return; }
    saveBtn.disabled = true; saveBtn.textContent = 'Saving…';
    try {
      const data = collect();
      if (isNew) await api.createProject(data); else await api.updateProject(id, data);
      saved = true; thumb.commit(); shots.commit();
      toast(isNew ? 'Project created' : 'Changes saved');
      navigate('/projects');
    } catch (ex) { errBox.textContent = errorList(ex); errBox.hidden = false; errBox.scrollIntoView({ block: 'center' }); } finally { saveBtn.disabled = false; saveBtn.textContent = isNew ? 'Create project' : 'Save changes'; }
  } },
    errBox,
    h('div', { class: 'card fieldset' }, h('h2', { text: 'Basics' }),
      h('div', { class: 'form-grid two' },
        h('div', { class: 'span-2' }, field('Title *', title)),
        h('div', { class: 'span-2' }, field('Short description *', short, 'Shown on the project card (max 300 characters).')),
        field('Category', category), field('Development status', status),
        field('Project date', date, 'Optional. Falls back to the creation date.'),
        isNew ? null : field('URL slug', slug, 'Used in the project link. Must be unique.'))),
    h('div', { class: 'card fieldset' }, h('h2', { text: 'Details' }),
      h('div', { class: 'form-grid' },
        field('Full description', desc, 'Line breaks are preserved.'),
        field('Technology stack', tech.el),
        field('Key features', features),
        field('Challenges', challenges),
        field('Lessons learned', lessons))),
    h('div', { class: 'card fieldset' }, h('h2', { text: 'Links' }),
      h('div', { class: 'form-grid two' }, field('GitHub repository URL', github), field('Live demonstration URL', live))),
    h('div', { class: 'card fieldset' }, h('h2', { text: 'Images' }),
      h('div', { class: 'form-grid' }, thumb.el, shots.el),
      h('p', { class: 'hint', text: 'JPG, PNG or WebP, up to 5 MB each.' })),
    h('div', { class: 'card fieldset' }, h('h2', { text: 'Visibility' }), h('div', { class: 'form-grid' }, featured.el, published.el)),
    h('div', { class: 'sticky-actions' },
      h('a', { class: 'btn btn--ghost', href: '#/projects', text: 'Cancel' }),
      h('button', { class: 'btn btn--ghost', type: 'button', text: 'Preview', onclick: preview }),
      saveBtn));

  clear(root);
  root.append(pageHeader(isNew ? 'New project' : 'Edit project'), form);
  title.focus();
  // Remove uploads that were never saved when leaving the page
  return () => { if (!saved) { thumb.discard(); shots.discard(); } };
}
