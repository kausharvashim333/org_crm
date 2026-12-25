export function getLeadAttribution(defaultSource = 'website_enquiry') {
  try {
    const params = new URLSearchParams(window.location.search);
    const utmSource = params.get('utm_source') || sessionStorage.getItem('lead_utm_source') || '';
    const utmMedium = params.get('utm_medium') || sessionStorage.getItem('lead_utm_medium') || '';
    const utmCampaign = params.get('utm_campaign') || sessionStorage.getItem('lead_utm_campaign') || '';

    if (utmSource) sessionStorage.setItem('lead_utm_source', utmSource);
    if (utmMedium) sessionStorage.setItem('lead_utm_medium', utmMedium);
    if (utmCampaign) sessionStorage.setItem('lead_utm_campaign', utmCampaign);

    return {
      source: defaultSource,
      utmSource,
      utmMedium,
      utmCampaign,
      pageUrl: window.location.pathname + window.location.search,
    };
  } catch {
    return { source: defaultSource };
  }
}

export function buildAdmissionUrlFromLead(lead, slug = '') {
  if (!lead) return '/admission';
  const params = new URLSearchParams();
  params.set('leadId', lead._id);
  if (lead.name) params.set('name', lead.name);
  if (lead.phone) params.set('phone', lead.phone);
  if (lead.email) params.set('email', lead.email);
  if (lead.city) params.set('city', lead.city);
  if (lead.state) params.set('state', lead.state);
  const cId = lead.courseId?._id || lead.courseId;
  if (cId) params.set('courseId', cId);
  else if (lead.courseInterest) params.set('course', lead.courseInterest);

  const pId = lead.partnerId?._id || lead.partnerId;
  if (slug) {
    return `/institute/${slug}/admission?${params.toString()}`;
  }
  if (pId) params.set('partnerId', pId);
  return `/admission?${params.toString()}`;
}
