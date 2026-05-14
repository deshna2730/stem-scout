import { supabase, hasSupabaseConfig, getClientId } from '../lib/supabaseClient';
export { hasSupabaseConfig };
import { opportunities as fallbackRaw } from '../data/opportunities';

export const PAGE_SIZE = 40;

export function dbToUi(row) {
  return {
    id: row.id,
    title: row.title,
    organization: row.organization,
    opportunityType: row.opportunity_type,
    stemFields: row.stem_fields || [],
    description: row.description,
    location: row.location,
    city: row.city || '',
    state: row.state || '',
    zip: row.zip || '',
    remoteStatus: row.remote_status,
    eligibleGrades: row.eligible_grades || [],
    minimumAge: row.minimum_age,
    costType: row.cost_type || [],
    stipend: row.stipend,
    season: row.season || [],
    deadline: row.deadline,
    status: row.status,
    selectivity: row.selectivity,
    officialUrl: row.official_url,
    tags: row.tags || [],
    under16Friendly: row.under16_friendly,
    beginnerFriendly: row.beginner_friendly,
    noExperienceRequired: row.no_experience_required,
    fullDescription: row.full_description || row.description,
    eligibility: row.eligibility || 'Check official eligibility before applying.',
    applicationRequirements: row.application_requirements || [],
    applicationSteps: row.application_steps || [],
    requiredMaterials: row.required_materials || [],
    deadlineDetails: row.deadline_details || row.deadline,
    costPayInfo: row.cost_pay_info || row.stipend,
    bestFor: row.best_for || '',
    similar: row.similar_opportunities || []
  };
}

export function uiToDb(o) {
  return {
    id: o.id,
    title: o.title,
    organization: o.organization,
    opportunity_type: o.opportunityType,
    stem_fields: o.stemFields || [],
    description: o.description,
    location: o.location,
    city: o.city || '',
    state: o.state || '',
    zip: o.zip || '',
    remote_status: o.remoteStatus,
    eligible_grades: o.eligibleGrades || [],
    minimum_age: o.minimumAge,
    cost_type: o.costType || [],
    stipend: o.stipend,
    season: o.season || [],
    deadline: o.deadline,
    status: o.status,
    selectivity: o.selectivity || '',
    official_url: o.officialUrl,
    tags: o.tags || [],
    under16_friendly: !!o.under16Friendly,
    beginner_friendly: !!o.beginnerFriendly,
    no_experience_required: !!o.noExperienceRequired,
    full_description: o.fullDescription || '',
    eligibility: o.eligibility || '',
    application_requirements: o.applicationRequirements || [],
    application_steps: o.applicationSteps || [],
    required_materials: o.requiredMaterials || [],
    deadline_details: o.deadlineDetails || '',
    cost_pay_info: o.costPayInfo || '',
    best_for: o.bestFor || '',
    similar_opportunities: o.similar || []
  };
}

function applyLocalFilters(items, filters) {
  const q = (filters.search || '').toLowerCase();
  return items.filter((o) => {
    const blob = [o.title,o.organization,o.opportunityType,o.description,o.location,o.city,o.state,o.zip,o.remoteStatus,o.status,o.selectivity,o.tags?.join(' '),o.stemFields?.join(' '),o.costType?.join(' '),o.season?.join(' ')].join(' ').toLowerCase();
    return (!q || blob.includes(q)) &&
      (!filters.organization || blob.includes(filters.organization.toLowerCase())) &&
      (!filters.location || blob.includes(filters.location.toLowerCase()) || (filters.location.toLowerCase() === 'remote' && o.remoteStatus === 'remote')) &&
      (!filters.grades?.length || filters.grades.every(g => o.eligibleGrades?.includes(g))) &&
      (!filters.ages?.length || filters.ages.every(a => o.minimumAge <= (a === 'under 14' ? 13 : a === '18+' ? 18 : Number(a)))) &&
      (!filters.fields?.length || filters.fields.every(f => o.stemFields?.includes(f))) &&
      (!filters.types?.length || filters.types.every(t => o.opportunityType === t)) &&
      (!filters.costs?.length || filters.costs.every(c => o.costType?.includes(c))) &&
      (!filters.times?.length || filters.times.every(t => o.season?.includes(t) || o.status === t)) &&
      (!filters.status || o.status === filters.status) &&
      (!filters.selectivity || o.selectivity === filters.selectivity) &&
      (!filters.under16Friendly || o.under16Friendly) &&
      (!filters.beginnerFriendly || o.beginnerFriendly) &&
      (!filters.noExperienceRequired || o.noExperienceRequired);
  });
}

export async function fetchOpportunities(filters = {}, page = 0, pageSize = PAGE_SIZE) {
  if (!hasSupabaseConfig) {
    const all = applyLocalFilters(fallbackRaw, filters);
    const start = page * pageSize;
    return { data: all.slice(start, start + pageSize), count: all.length, source: 'fallback' };
  }
  let query = supabase.from('opportunities').select('*', { count: 'exact' });
  if (filters.search) {
    const s = `%${filters.search}%`;
    query = query.or(`title.ilike.${s},organization.ilike.${s},description.ilike.${s},location.ilike.${s},city.ilike.${s},state.ilike.${s},zip.ilike.${s}`);
  }
  if (filters.organization) query = query.ilike('organization', `%${filters.organization}%`);
  if (filters.location) {
    const l = filters.location.trim();
    if (l.toLowerCase() === 'remote') query = query.eq('remote_status', 'remote');
    else query = query.or(`zip.eq.${l},city.ilike.%${l}%,state.ilike.%${l}%,location.ilike.%${l}%`);
  }
  if (filters.grades?.length) filters.grades.forEach(g => { query = query.contains('eligible_grades', [g]); });
  if (filters.ages?.length) {
    const maxAge = Math.max(...filters.ages.map(a => a === 'under 14' ? 13 : a === '18+' ? 18 : Number(a)));
    query = query.lte('minimum_age', maxAge);
  }
  if (filters.fields?.length) filters.fields.forEach(f => { query = query.contains('stem_fields', [f]); });
  if (filters.types?.length) query = query.in('opportunity_type', filters.types);
  if (filters.costs?.length) filters.costs.forEach(c => { query = query.contains('cost_type', [c]); });
  if (filters.times?.length) filters.times.forEach(t => { query = query.contains('season', [t]); });
  if (filters.status) query = query.eq('status', filters.status);
  if (filters.selectivity) query = query.eq('selectivity', filters.selectivity);
  if (filters.under16Friendly) query = query.eq('under16_friendly', true);
  if (filters.beginnerFriendly) query = query.eq('beginner_friendly', true);
  if (filters.noExperienceRequired) query = query.eq('no_experience_required', true);
  const from = page * pageSize;
  const to = from + pageSize - 1;
  const { data, error, count } = await query.order('title').range(from, to);
  if (error) throw error;
  return { data: (data || []).map(dbToUi), count: count || 0, source: 'supabase' };
}

export async function fetchAllForRecommendations(filters = {}) {
  if (!hasSupabaseConfig) return applyLocalFilters(fallbackRaw, filters);
  const { data, error } = await supabase.from('opportunities').select('*').limit(500);
  if (error) throw error;
  return (data || []).map(dbToUi);
}

export async function fetchSaved() {
  if (!hasSupabaseConfig) return [];
  const client_id = getClientId();
  const { data, error } = await supabase.from('saved_opportunities').select('*, opportunities(*)').eq('client_id', client_id).order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []).map(r => ({ id: r.opportunity_id, dbId: r.id, title: r.opportunities?.title || r.opportunity_id, deadline: r.opportunities?.deadline || '', reminder: r.reminder }));
}

export async function saveOpportunity(o, reminder = 'remind me 14 days before deadline') {
  if (!hasSupabaseConfig) return null;
  const client_id = getClientId();
  const { error } = await supabase.from('saved_opportunities').upsert({ client_id, opportunity_id: o.id, reminder }, { onConflict: 'client_id,opportunity_id' });
  if (error) throw error;
  await supabase.from('alerts').insert({ client_id, opportunity_id: o.id, reminder_type: reminder.replace('remind me ', '') });
}

export async function updateSavedReminder(opportunityId, reminder) {
  if (!hasSupabaseConfig) return;
  const client_id = getClientId();
  const { error } = await supabase.from('saved_opportunities').update({ reminder }).eq('client_id', client_id).eq('opportunity_id', opportunityId);
  if (error) throw error;
}

export async function deleteSaved(opportunityId) {
  if (!hasSupabaseConfig) return;
  const client_id = getClientId();
  const { error } = await supabase.from('saved_opportunities').delete().eq('client_id', client_id).eq('opportunity_id', opportunityId);
  if (error) throw error;
}

export async function fetchApplied() {
  if (!hasSupabaseConfig) return [];
  const client_id = getClientId();
  const { data, error } = await supabase.from('applied_opportunities').select('*, opportunities(title, organization)').eq('client_id', client_id).order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []).map(r => ({ id: r.opportunity_id, title: r.opportunities?.title || r.opportunity_id, organization: r.opportunities?.organization || '', applicationDate: r.application_date || '', followUpDate: r.follow_up_date || '', status: r.status, notes: r.notes || '' }));
}

export async function markApplied(o) {
  if (!hasSupabaseConfig) return;
  const client_id = getClientId();
  const { error } = await supabase.from('applied_opportunities').upsert({ client_id, opportunity_id: o.id, status: 'Applied' }, { onConflict: 'client_id,opportunity_id' });
  if (error) throw error;
}

export async function updateApplied(opportunityId, patch) {
  if (!hasSupabaseConfig) return;
  const client_id = getClientId();
  const dbPatch = {
    application_date: patch.applicationDate,
    follow_up_date: patch.followUpDate,
    status: patch.status,
    notes: patch.notes
  };
  Object.keys(dbPatch).forEach(k => dbPatch[k] === undefined && delete dbPatch[k]);
  const { error } = await supabase.from('applied_opportunities').update(dbPatch).eq('client_id', client_id).eq('opportunity_id', opportunityId);
  if (error) throw error;
}

export async function deleteApplied(opportunityId) {
  if (!hasSupabaseConfig) return;
  const client_id = getClientId();
  const { error } = await supabase.from('applied_opportunities').delete().eq('client_id', client_id).eq('opportunity_id', opportunityId);
  if (error) throw error;
}
