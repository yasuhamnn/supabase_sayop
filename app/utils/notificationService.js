import { supabase } from '../../supabaseClient'

/**
 * Notifies all admins about a new report submission.
 * 
 * @param {string} reportId - The ID of the newly created report.
 * @param {string} reporterName - The name of the volunteer who submitted the report.
 */
export const notifyAdminsOfNewReport = async (reportId, reporterName) => {
  try {
    // 1. Fetch all admin users
    const { data: admins, error: fetchError } = await supabase
      .from('users')
      .select('id, fcm_token')
      .eq('role', 'admin');

    if (fetchError) throw fetchError;
    if (!admins || admins.length === 0) {
      console.warn("No admin users found. Ensure your 'users' table has RLS policies allowing volunteers to read admin IDs, or that admin roles are correctly set.");
      return;
    }

    // 2. Prepare notification records for each admin
    const notifications = admins.map(admin => ({
      user_id: admin.id,
      type: 'new_report',
      title: 'New Mangrove Report',
      body: `${reporterName} has submitted a new report for verification.`,
      is_read: false,
      meta: { reportId },
      created_at: new Date().toISOString()
    }));

    // 3. Insert into the notifications table
    const { error: insertError } = await supabase
      .from('notifications')
      .insert(notifications);

    if (insertError) throw insertError;

    // Note: To actually trigger the phone's vibration/popup (Push), 
    // you should create a Supabase Edge Function that listens to the 
    // 'notifications' table INSERT event and calls the FCM/Expo API.
    
  } catch (error) {
    console.error('Error notifying admins:', error);
  }
}