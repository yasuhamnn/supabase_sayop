import { supabase } from '../../supabaseClient'

/**
 * Fetches all notifications for the currently logged-in admin.
 */
export const getAdminNotifications = async () => {
  try {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return []

    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (error) throw error
    return data || []
  } catch (error) {
    console.error('Error fetching admin notifications:', error)
    return []
  }
}

/**
 * Fetches the count of unread notifications for the currently logged-in admin.
 */
export const getUnreadAdminNotificationsCount = async () => {
  try {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return 0

    const { count, error } = await supabase
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('is_read', false)

    if (error) throw error
    return count || 0
  } catch (error) {
    console.error('Error fetching admin unread count:', error)
    return 0
  }
}

/**
 * Marks a specific notification as read.
 */
export const markAdminNotificationAsRead = async (notificationId) => {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId)

  if (error) throw error
}

/**
 * Marks all unread notifications as read for the current admin.
 */
export const markAllAdminNotificationsAsRead = async () => {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return

  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', user.id)
    .eq('is_read', false)

  if (error) throw error
}

/**
 * Subscribes to real-time notification inserts for the specific admin user.
 */
export const subscribeToAdminNotifications = (userId, onEvent) => {
  // Use a unique suffix to prevent "cannot add callbacks after subscribe" error
  // when multiple components (like Nav and Page) subscribe simultaneously.
  const uniqueId = Math.random().toString(36).slice(2, 9);
  return supabase
    .channel(`admin_notifications_${userId}_${uniqueId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` }, (payload) => {
      onEvent(payload)
    })
    .subscribe()
}