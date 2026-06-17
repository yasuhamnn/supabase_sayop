// import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
// import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

// serve(async (req) => {
//   try {
//     const payload = await req.json()
//     const record = payload.record // This is the new row from the 'notifications' table

//     // Initialize Supabase Client with Service Role Key for admin access
//     const supabase = createClient(
//       Deno.env.get('SUPABASE_URL') ?? '',
//       Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
//     )

//     // 1. Fetch the recipient's push token from the users table
//     const { data: user, error: userError } = await supabase
//       .from('users')
//       .select('fcm_token')
//       .eq('id', record.user_id)
//       .single()

//     if (userError || !user?.fcm_token) {
//       return new Response(JSON.stringify({ message: "No token found for user" }), { status: 200 })
//     }

//     // 2. Send the notification to Expo's Push API
//     const response = await fetch('https://exp.host/--/api/v2/push/send', {
//       method: 'POST',
//       headers: {
//         'Content-Type': 'application/json',
//         'Accept': 'application/json',
//       },
//       body: JSON.stringify({
//         to: user.fcm_token,
//         title: record.title,
//         body: record.body,
//         data: record.meta, // Pass along reportId etc.
//         sound: 'default',
//         priority: 'high',
//       }),
//     })

//     const result = await response.json()
//     return new Response(JSON.stringify(result), {
//       headers: { "Content-Type": "application/json" },
//       status: 200,
//     })

//   } catch (error) {
//     return new Response(JSON.stringify({ error: error.message }), { status: 500 })
//   }
// })