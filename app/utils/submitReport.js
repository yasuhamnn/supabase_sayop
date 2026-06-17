import { supabase } from '../../supabaseClient'

/**
 * Uploads an image to the 'reports' bucket in Supabase Storage.
 * 
 * @param {string} uri - The local URI of the image.
 * @returns {Promise<string>} - The public URL of the uploaded image.
 */
export async function uploadReportImage(uri) {
  try {
    const { data: authData } = await supabase.auth.getUser();
    const user = authData?.user;
    if (!user) throw new Error('No user session found');

    const fileExt = uri.split('.').pop()?.toLowerCase() || 'jpg';
    // Create a unique file path: user_id/timestamp.extension
    const fileName = `${user.id}/${Date.now()}.${fileExt}`;
    
    const response = await fetch(uri);
    const arrayBuffer = await response.arrayBuffer();

    const { error: uploadError } = await supabase.storage
      .from('reports') // Ensure you create this bucket in Supabase Dashboard
      .upload(fileName, arrayBuffer, {
        contentType: `image/${fileExt === 'jpg' ? 'jpeg' : fileExt}`,
        upsert: false
      });

    if (uploadError) throw uploadError;

    const { data: { publicUrl } } = supabase.storage
      .from('reports')
      .getPublicUrl(fileName);

    return publicUrl;
  } catch (error) {
    throw new Error(`Image upload failed: ${error.message}`);
  }
}

/**
 * Submits a mangrove report to Firestore.
 *
 * @param {Object} reportData - Report fields from the UI.
 * @param {string} reportData.imageUri - Local URI of the captured image.
 * @param {string} [reportData.imageUrl] - Supabase/Firebase Storage public URL (set after upload).
 * @param {number} reportData.latitude
 * @param {number} reportData.longitude
 * @param {string} [reportData.species] - Detected species name.
 * @param {number|null} [reportData.speciesConfidence] - AI confidence score.
 * @param {'healthy'|'unhealthy'|null} [reportData.healthStatus] - Health classification.
 * @param {string} [reportData.notes] - Volunteer field notes.
 * @param {string} [reportData.street]
 * @param {string} [reportData.purok]
 * @param {string} [reportData.barangay]
 * @param {string} [reportData.city]
 * @param {string} [reportData.province]
 * @param {string} [reportData.region]
 * @param {string} [reportData.country]
 * @param {string} [reportData.formattedAddress]
 * @param {string[]} [reportData.additionalImageUrls] - Array of public URLs for field note photos.
 * @param {string} [reportData.timestamp] - ISO timestamp from camera capture.
 * @returns {Promise<string>} The document ID of the created report.
 */
export async function submitReport(reportData = {}) {
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    throw new Error('User must be signed in to submit a report.');
  }
  
  const {
    imageUri,
    imageUrl = null,
    latitude,
    longitude,
    species = null,
    speciesConfidence = null,
    healthStatus = null,
    notes = null,
    street = null,
    purok = null,
    barangay = null,
    city = null,
    province = null,
    region = null,
    country = null,
    formattedAddress = null,
    additionalImageUrls = [],
    timestamp = null,
  } = reportData

  // Validate required fields
  if (latitude == null || longitude == null) {
    throw new Error('latitude and longitude are required.')
  }

  if (!imageUri && !imageUrl) {
    throw new Error('Either imageUri or imageUrl must be provided.')
  }

  // Validate health_status enum
  const allowedHealthStatuses = ['healthy', 'unhealthy', null]
  if (healthStatus && !allowedHealthStatuses.includes(healthStatus)) {
    throw new Error(
      `Invalid healthStatus "${healthStatus}". Must be "healthy", "unhealthy", or null.`
    )
  }

  const docData = {
    user_id: user.id,
    image_uri: imageUri || null,
    image_url: imageUrl,
    latitude: Number(latitude),
    longitude: Number(longitude),
    species,
    species_confidence: speciesConfidence != null ? Number(speciesConfidence) : null,
    health_status: healthStatus,
    notes,
    street,
    purok,
    barangay,
    city,
    province,
    region,
    country,
    formatted_address: formattedAddress,
    additional_images: additionalImageUrls,
    captured_at: timestamp || null,
  }

  // Strip undefined values
  Object.keys(docData).forEach((key) => {
    if (docData[key] === undefined) {
      delete docData[key]
    }
  })

  const { data, error } = await supabase.from('reports').insert([docData]).select();

  if (error) throw error;
  return data[0].id;
}

/**
 * Updates an existing report's fields (e.g. after image upload completes).
 *
 * @param {string} reportId - Firestore document ID of the report.
 * @param {Object} updates - Partial fields to update.
 * @returns {Promise<void>}
 */
export async function updateReport(reportId, updates = {}) {
  if (!reportId) {
    throw new Error('reportId is required to update a report.')
  }

  const allowedFields = [
    'image_url',
    'species',
    'species_confidence',
    'health_status',
    'notes',
    'report_status',
  ]

  const sanitized = {}
  Object.keys(updates).forEach((key) => {
    if (allowedFields.includes(key) && updates[key] !== undefined) {
      sanitized[key] = updates[key]
    }
  })

  if (sanitized.species_confidence != null) {
    sanitized.species_confidence = Number(sanitized.species_confidence)
  }

  sanitized.updated_at = new Date().toISOString();

  const { error } = await supabase.from('reports').update(sanitized).eq('id', reportId);
  if (error) throw error;
}

/**
 * Validates report_status transitions:
 *   pending_verification → active → resolved
 *
 * @param {string} currentStatus
 * @param {string} newStatus
 * @returns {boolean}
 */
export function isValidStatusTransition(currentStatus, newStatus) {
  const transitions = {
    pending_verification: ['active'],
    active: ['resolved'],
    resolved: [],
  }

  return (transitions[currentStatus] || []).includes(newStatus)
}