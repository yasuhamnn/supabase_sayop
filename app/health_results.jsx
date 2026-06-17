import React, { useState } from 'react'
import { StyleSheet, Text, View, TextInput, TouchableOpacity, ScrollView, SafeAreaView, Image, Alert, ActivityIndicator } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { submitReport, uploadReportImage } from './utils/submitReport'
import { Ionicons } from '@expo/vector-icons'
import * as ImagePicker from 'expo-image-picker'
import { supabase } from '../supabaseClient'
import { notifyAdminsOfNewReport } from './utils/notificationService'
import {
  useFonts,
  Montserrat_400Regular,
  Montserrat_600SemiBold,
  Montserrat_700Bold,
} from '@expo-google-fonts/montserrat'

export default function HealthResult() {
  const router = useRouter()
  const params = useLocalSearchParams()

  const [fieldNotes, setFieldNotes] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [additionalImages, setAdditionalImages] = useState([])

  const [fontsLoaded] = useFonts({
    Montserrat_400Regular,
    Montserrat_600SemiBold,
    Montserrat_700Bold,
  })
  if (!fontsLoaded) return null

  // Placeholder state for AI health result
  // Compute readable location
  const readableLocationParts = [
    params.purok ? `Purok ${params.purok}` : null,
    params.street,
    params.barangay ? `Barangay ${params.barangay}` : null,
    params.city || params.subregion,
  ].filter(Boolean)

  // Join parts and fallback to formattedAddress if reconstruction fails
  const readableLocation = readableLocationParts.join(', ') || params.formattedAddress || 'N/A'
  const healthResult = '' // empty for now
  const healthDescription = '' // empty for now

  const formattedDate = params.timestamp
    ? new Date(params.timestamp).toLocaleString()
    : 'Unknown Date'

  const pickAdditionalImages = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        quality: 0.6,
      })

      if (!result.canceled) {
        const newUris = result.assets.map(asset => asset.uri)
        setAdditionalImages(prev => [...prev, ...newUris])
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick images.')
    }
  }

  const removeAdditionalImage = (index) => {
    setAdditionalImages(prev => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async () => {
    if (isSubmitting) return

    if (!params.latitude || !params.longitude) {
      Alert.alert('Missing Location', 'Latitude and longitude are required to submit a report.')
      return
    }

    setIsSubmitting(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        throw new Error('User session not found. Please sign in again.')
      }

      // 1. Upload all additional images first
      const uploadedUrls = []
      for (const uri of additionalImages) {
        const url = await uploadReportImage(uri)
        uploadedUrls.push(url)
      }

      // 2. Submit the full report
      const createdReportId = await submitReport({
        imageUri: params.imageUri || null,
        latitude: params.latitude,
        longitude: params.longitude,
        species: params.speciesName || null,
        notes: fieldNotes.trim() || null,
        street: params.street || null,
        purok: params.purok || null,
        barangay: params.barangay || null,
        city: params.city || null,
        province: params.subregion || null,
        region: params.region || null,
        country: params.country || null,
        formattedAddress: params.formattedAddress || null,
        additionalImageUrls: uploadedUrls,
        timestamp: params.timestamp || null,
      })

      // 3. Notify admins about the new report
      // (Assuming submitReport returns the created report object with an id)
      if (createdReportId) {
        const reporterName = user.user_metadata?.full_name || 'A volunteer'
        await notifyAdminsOfNewReport(createdReportId, reporterName)
      }

      Alert.alert(
        'Report Submitted',
        'Your report has been sent to the admin for verification. You will be notified once it is reviewed.',
        [
          {
            text: 'OK',
            onPress: () => router.replace('/dashboard'),
          },
        ]
      )
    } catch (error) {
      Alert.alert('Submission Failed', error.message || 'An unexpected error occurred. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>

        {/* Captured Image Preview */}
        <View style={styles.imageCard}>
          {params.imageUri ? (
            <Image source={{ uri: params.imageUri }} style={styles.image} />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Ionicons name="image-outline" size={50} color="#9CA3AF" />
            </View>
          )}
        </View>

        {/* Health Status Card */}
        <View style={styles.card}>
          <View style={styles.statusRow}>
            <View style={styles.iconCircle}>
              <Ionicons name="heart-circle-outline" size={26} color="#6DAA1A" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.healthTitle}>{healthResult || 'Health Status'}</Text>
              <Text style={styles.healthDescription}>
                {healthDescription || 'Classification will appear here once AI model is implemented.'}
              </Text>
              <Text style={styles.healthDisclaimer}>
                Classification generated by trained AI model. Intended for preliminary environmental assessment only.
              </Text>
            </View>
          </View>
        </View>

        {/* Field Notes */}
        <View style={styles.card}>
          <Text style={styles.label}>Field Notes (Optional)</Text>
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.textArea}
              multiline
              placeholder="Describe any additional observations: debris, oil spills, unusual conditions, wildlife presence, weather conditions..."
              placeholderTextColor="#9CA3AF"
              value={fieldNotes}
              onChangeText={setFieldNotes}
              maxLength={500}
            />
            <View style={styles.footerInsideInput}>
              {additionalImages.length > 0 && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.imagePreviewScroll}>
                  {additionalImages.map((uri, index) => (
                    <View key={index} style={styles.previewThumbnailWrapper}>
                      <Image source={{ uri }} style={styles.previewThumbnail} />
                      <TouchableOpacity 
                        style={styles.removeThumbnailBtn} 
                        onPress={() => removeAdditionalImage(index)}
                      >
                        <Ionicons name="close-circle" size={16} color="#FF4D4F" />
                      </TouchableOpacity>
                    </View>
                  ))}
                </ScrollView>
              )}
              <TouchableOpacity onPress={pickAdditionalImages} style={styles.inputAttachBtn}>
                <Ionicons name="attach-outline" size={16} color="#34A232" />
              </TouchableOpacity>
            </View>
          </View>

          <Text style={styles.charCount}>{fieldNotes.length}/500 characters</Text>
        </View>

        {/* Report Summary */}
        <View style={styles.card}>
          <Text style={styles.label}>Report Summary</Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Species:</Text>
            <Text style={styles.summaryValue}>{params.speciesName || 'N/A'}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Condition:</Text>
            <Text style={[styles.summaryValue, { color: healthResult ? '#2DA031' : '#6E756A' }]}>{healthResult || 'Pending Analysis'}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Current Location:</Text>
            <Text style={styles.summaryValue}>{readableLocation || params.formattedAddress || 'N/A'}</Text>
          </View>

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Latitude:</Text>
            <Text style={styles.summaryValue}>{params.latitude || 'N/A'}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Longitude:</Text>
            <Text style={styles.summaryValue}>{params.longitude || 'N/A'}</Text>
          </View>
          
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Date:</Text>
            <Text style={styles.summaryValue}>{formattedDate}</Text>
          </View>
        </View>

      </ScrollView>

      {/* Floating Header Overlay */}
      <SafeAreaView style={styles.headerOverlay} pointerEvents="box-none">
        <View style={styles.topOverlay}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={20} color="#304018" />
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      {/* Fixed Action Button Dock */}
      <View style={styles.buttonDock}>
        <TouchableOpacity
          style={[styles.primaryButton, isSubmitting && styles.primaryButtonDisabled]}
          onPress={handleSubmit}
          disabled={isSubmitting}
          activeOpacity={0.8}
        >
          {isSubmitting ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Ionicons name="checkmark-circle-outline" size={22} color="#FFFFFF" />
          )}
          <Text style={styles.primaryButtonText}>
            {isSubmitting ? 'Submitting...' : 'Submit Report'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FBFCF7',
  },
  content: {
    padding: 16,
    paddingBottom: 30,
    paddingTop: 80,
  },
  headerOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  topOverlay: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingTop: 35,
    backgroundColor: 'transparent',
  },
  backButton: {
    width: 34,
    height: 34,
    borderRadius: 15,
    backgroundColor: 'rgba(239, 245, 232, 1)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E8ECDD',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  iconCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#DDF3D6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  healthTitle: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 16,
    color: '#10200F',
    marginBottom: 4,
  },
  healthDescription: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 13,
    color: '#4B5563',
    marginBottom: 6,
  },
  healthDisclaimer: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 11,
    fontStyle: 'italic',
    color: '#9CA3AF',
  },
  label: {
    fontSize: 14,
    fontFamily: 'Montserrat_600SemiBold',
    color: '#374151',
    marginBottom: 6,
  },
  inputContainer: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
    marginBottom: 8,
    overflow: 'hidden',
  },
  inputAttachBtn: {
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
    marginLeft: 10,
  },
  imagePreviewScroll: {
    flex: 1,
  },
  previewThumbnailWrapper: {
    position: 'relative',
    marginRight: 12,
    paddingTop: 4,
  },
  previewThumbnail: {
    width: 40,
    height: 40,
    borderRadius: 8,
  },
  removeThumbnailBtn: {
    position: 'absolute',
    top: -4,
    right: -6,
    backgroundColor: '#fff',
    borderRadius: 10,
  },
  textArea: {
    padding: 12,
    paddingBottom: 4,
    minHeight: 80,
    fontFamily: 'Montserrat_400Regular',
    fontSize: 13,
    textAlignVertical: 'top',
  },
  footerInsideInput: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
    padding: 8,
  },
  charCount: {
    marginTop: 4,
    fontSize: 11,
    fontFamily: 'Montserrat_400Regular',
    color: '#9CA3AF',
    textAlign: 'right',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  summaryLabel: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: 13,
    color: '#374151',
  },
  summaryValue: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 13,
    color: '#10200F',
    textAlign: 'right',
    flexShrink: 1,
    marginLeft: 8,
  },
  buttonDock: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingBottom: 35,
  },
  primaryButton: {
    height: 60,
    borderRadius: 16,
    backgroundColor: '#6daa1a',
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
  },
  primaryButtonDisabled: {
    backgroundColor: '#A7C98A',
  },
  primaryButtonText: {
    marginLeft: 8,
    color: '#FFFFFF',
    fontSize: 14,
    fontFamily: 'Montserrat_700Bold',
  },
})