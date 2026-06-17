import React from 'react'
import { StyleSheet, Text, View, TouchableOpacity } from 'react-native'
import { Ionicons, Feather } from '@expo/vector-icons'
import { Link } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

const TABS = [
  { key: 'home', label: 'Home', icon: 'home', href: '/dashboard' },
  { key: 'map', label: 'Map', icon: 'map', href: '/map' },
  { key: 'scan', icon: 'camera-outline', href: '/camera', isCenter: !0 },
  { key: 'alert', label: 'Alert', icon: 'bell', href: '/notification' },
  { key: 'profile', label: 'Profile', icon: 'user', href: '/profile' },
]

export default function BottomNav({ activeTab = 'home' }) {
  const insets = useSafeAreaInsets()

  return (
    <>
      <View style={[styles.bottomNav, { paddingBottom: Math.max(insets.bottom, 12), height: 60 + Math.max(insets.bottom, 12) }]}>
        {TABS.map((tab) => {
          const isActive = activeTab === tab.key

          if (tab.isCenter) {
            return (
              <Link key={tab.key} href={tab.href} asChild>
                <TouchableOpacity style={styles.cameraWrapper} activeOpacity={0.86}>
                  <View style={styles.cameraBackground}>
                    <View style={styles.cameraButton}>
                      <Ionicons name="camera-outline" size={24} color="#fff" />
                    </View>
                  </View>
                </TouchableOpacity>
              </Link>
            )
          }

          return (
            <Link key={tab.key} href={tab.href} asChild>
              <TouchableOpacity style={styles.navItem} activeOpacity={0.8}>
                <View style={styles.navIconWrap}>
                  <Feather name={tab.icon} size={18} color={isActive ? '#3D5F18' : '#B8BEB3'} />
                </View>
                <Text style={[styles.navText, isActive && styles.activeNavText]}>{tab.label}</Text>
              </TouchableOpacity>
            </Link>
          )
        })}
      </View>
    </>
  )
}

const styles = StyleSheet.create({
  bottomNav: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F0F2E8',
  },
  navItem: { width: '20%', alignItems: 'center', justifyContent: 'center' },
  navIconWrap: { width: 22, height: 20, alignItems: 'center', justifyContent: 'center' },
  navText: { marginTop: 4, fontSize: 10, color: '#8E958A', fontFamily: 'Montserrat_500Medium' },
  activeNavText: { color: '#3D5F18' },
  cameraWrapper: { width: '20%', alignItems: 'center', justifyContent: 'center', marginTop: -30 },
  cameraBackground: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center' },
  cameraButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#3EAA2B',
    justifyContent: 'center',
    alignItems: 'center',
  },
})