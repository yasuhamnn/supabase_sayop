
import React, { useEffect, useRef, useState } from 'react'
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, Animated, Alert, Image, ActivityIndicator } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import * as ImagePicker from 'expo-image-picker'
import { Ionicons, Feather } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import BottomNav from './components/BottomNav'
import { supabase } from '../supabaseClient'
import { getUserProfile } from './utils/userService'
import { signOutUser } from './utils/authService'

export default function Profile() {
  const router = useRouter()

  const fadeAnim = useRef(new Animated.Value(0)).current
  const slideAnim = useRef(new Animated.Value(10)).current

  const [userData, setUserData] = useState(null)
  const [userEmail, setUserEmail] = useState('')
  const [loading, setLoading] = useState(true)
  const [avatarUrl, setAvatarUrl] = useState(null)
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start()
  }, [])

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const profile = await getUserProfile()
        if (!profile) {
          setLoading(false)
          return
        }

        setUserData(profile)
        setUserEmail(profile.email)
        setAvatarUrl(profile.avatar_url || null)
      } catch (error) {
        console.error('Error fetching user data:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchUserData()
  }, [])

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.5,
      })

      if (!result.canceled) {
        uploadAvatar(result.assets[0].uri)
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick image.')
    }
  }

  const uploadAvatar = async (uri) => {
    try {
      setUploading(true)
      const { data: authData } = await supabase.auth.getUser()
      const user = authData?.user
      if (!user) throw new Error('No user session found')

      // 1. Prepare file for upload
      const fileExt = uri.split('.').pop()?.toLowerCase() || 'jpg'
      const fileName = `${user.id}.${fileExt}`
      const filePath = fileName

      const response = await fetch(uri)
      const arrayBuffer = await response.arrayBuffer()

      // 2. Upload to Supabase Storage (Bucket name: "avatars")
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, arrayBuffer, {
          contentType: `image/${fileExt === 'jpg' ? 'jpeg' : fileExt}`,
          upsert: true
        })

      if (uploadError) throw uploadError

      // 3. Get Public URL
      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath)

      // 4. Update the 'users' table with the new avatar_url
      const { error: updateError } = await supabase
        .from('users')
        .update({ avatar_url: publicUrl })
        .eq('id', user.id)

      if (updateError) throw updateError
      
      // Add a timestamp to the URL to bypass caching when the user replaces their photo
      const cacheBusterUrl = `${publicUrl}?t=${Date.now()}`
      setAvatarUrl(cacheBusterUrl)
      setUserData(prev => prev ? { ...prev, avatar_url: cacheBusterUrl } : null)
    } catch (error) {
      Alert.alert('Upload Error', error.message || 'Network request failed')
    } finally {
      setUploading(false)
    }
  }

  const fullName = userData?.full_name || 'User'
  const role = (userData?.role || 'volunteer').toUpperCase()
  const avatarInitial = (fullName || 'U').charAt(0).toUpperCase()

  const handleSignOut = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to log out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Logout', 
          style: 'destructive',
          onPress: async () => {
            try {
              await signOutUser()
              router.replace('/Sign_In')
            } catch (error) {
              Alert.alert('Error', 'Failed to log out.')
            }
          } 
        },
      ]
    )
  }

  return (
    <SafeAreaView style={styles.container}>
      <Animated.View style={{ flex: 1, opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
      <ScrollView contentContainerStyle={styles.content}>

        {/* Header */}
        <View style={styles.header}>
          <View style={styles.brandWrap}>
            <Text style={styles.title}>Profile</Text>
          </View>

          <TouchableOpacity style={styles.backButton} activeOpacity={0.85} onPress={handleSignOut}>
            <Ionicons name="log-out-outline" size={19} color="#10200F" />
          </TouchableOpacity>
        </View>

        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarContainer}>
            <TouchableOpacity style={[styles.avatar, { backgroundColor: '#EFF5E8' }]} onPress={pickImage} disabled={uploading}>
              {avatarUrl ? (
                <Image source={{ uri: avatarUrl }} style={styles.avatarImage} />
              ) : (
                <Text style={styles.avatarInitial}>{avatarInitial}</Text>
              )}
              {uploading && (
                <View style={styles.uploadOverlay}>
                  <ActivityIndicator color="#fff" />
                </View>
              )}
            </TouchableOpacity>
            <TouchableOpacity style={styles.editAvatarBtn} onPress={pickImage}>
              <Ionicons name="camera" size={14} color="#fff" />
            </TouchableOpacity>
          </View>
          
          <Text style={styles.userName}>{fullName}</Text>
          <Text style={styles.userRole}>{role}</Text>
          <View style={styles.emailBadge}>
            <Text style={styles.userEmail}>{userEmail}</Text>
          </View>
        </View>

        {/* Statistics Row (Nested in Profile or Separate) */}
        <View style={styles.section}>
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>0</Text>
              <Text style={styles.statLabel}>REPORTS</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>0</Text>
              <Text style={styles.statLabel}>RESOLUTION</Text>
            </View>
          </View>
        </View>

        {/* Settings Groups */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>ACCOUNT SETTINGS</Text>
          <View style={styles.settingsCard}>
            <SettingRow 
              icon="person-outline" 
              label="Edit Profile" 
              onPress={() => router.push('/edit_profile')}
            />
            <SettingRow 
              icon="lock-closed-outline" 
              label="Change Password" 
              onPress={() => router.push('/change_password')}
            />
            <SettingRow icon="shield-checkmark-outline" label="Privacy & Security" last />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>SUPPORT & APP</Text>
          <View style={styles.settingsCard}>
            <SettingRow icon="settings-outline" label="Preferences" />
            <SettingRow icon="help-circle-outline" label="About the Model" />
            <SettingRow icon="information-circle-outline" label="Help Center" last />
          </View>
        </View>

        <TouchableOpacity style={styles.logoutButton} onPress={handleSignOut}>
          <Text style={styles.logoutButtonText}>Logout</Text>
        </TouchableOpacity>

      </ScrollView>
      </Animated.View>

      <BottomNav activeTab="profile" />
    </SafeAreaView>
  )
}

const SettingRow = ({ icon, label, last, onPress }) => (
  <TouchableOpacity style={[styles.row, !last && styles.rowBorder]} onPress={onPress} activeOpacity={0.7}>
    <View style={styles.rowLeft}>
      <View style={styles.iconBox}>
        <Ionicons name={icon} size={20} color="#34A232" />
      </View>
      <Text style={styles.rowLabel}>{label}</Text>
    </View>
    <Ionicons name="chevron-forward" size={18} color="#D1D5DB" />
  </TouchableOpacity>
)

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FBFCF7' },
  content: { paddingHorizontal: 14, paddingTop: 18, paddingBottom: 140 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  brandWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontSize: 22,
    fontFamily: 'Montserrat_700Bold',
    color: '#10200F',
    letterSpacing: -0.3,
  },
  backButton: {
    width: 33,
    height: 33,
    borderRadius: 20,
    backgroundColor: '#EFF5E8',
    alignItems: 'center',
    justifyContent: 'center',
  },

  profileCard: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E8ECDD',
    marginBottom: 24,
    shadowColor: '#A7B195',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInitial: { color: '#437105', fontFamily: 'Montserrat_700Bold', fontSize: 28 },
  avatarImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  editAvatarBtn: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#34A232',
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 3,
    borderColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  uploadOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 40,
  },
  userName: {
    fontSize: 20,
    color: '#10200F',
    fontFamily: 'Montserrat_700Bold',
  },
  userRole: {
    fontSize: 13,
    color: '#7B8177',
    fontFamily: 'Montserrat_500Medium',
    marginTop: 4,
  },
  emailBadge: {
    backgroundColor: '#EFF5E8',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 10,
  },
  userEmail: {
    fontSize: 12,
    color: '#437105',
    fontFamily: 'Montserrat_600SemiBold',
  },
  section: {
    marginBottom: 20,
  },
  sectionLabel: {
    fontSize: 11,
    letterSpacing: 1,
    color: '#6E756A',
    fontFamily: 'Montserrat_700Bold',
    marginBottom: 8,
    marginLeft: 4,
  },
  statsRow: { flexDirection: 'row', gap: 12 },
  statBox: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E8ECDD',
    paddingVertical: 12,
    alignItems: 'center',
  },
  statValue: { fontSize: 22, color: '#2DA031', fontFamily: 'Montserrat_700Bold', marginBottom: 2 },
  statLabel: { fontSize: 10, color: '#6E756A', fontFamily: 'Montserrat_600SemiBold' },

  settingsCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E8ECDD',
    overflow: 'hidden',
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: '#F3F5ED' },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#F7FCF2', justifyContent: 'center', alignItems: 'center' },
  rowLabel: { fontSize: 14, color: '#10200F', fontFamily: 'Montserrat_500Medium' },
  logoutButton: {
    backgroundColor: '#6daa1a',
    padding: 15,
    borderRadius: 15,
    alignItems: 'center',
    marginTop: 2,
    marginHorizontal: 4,
  },
  logoutButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontFamily: 'Montserrat_700Bold',
  },
})