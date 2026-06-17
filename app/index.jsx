import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { Redirect } from 'expo-router';
import { supabase } from '../supabaseClient';

export default function Index() {
  const [rootLoading, setRootLoading] = useState(true);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setUser(session?.user ?? null);
      setRootLoading(false);
    };
    checkUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (rootLoading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#6daa1a" />
      </View>
    );
  }

  // If no user is logged in, redirect to Sign In
  if (!user) {
    return <Redirect href="/Sign_In" />;
  }

  // If logged in, go to Dashboard
  return <Redirect href="/dashboard" />;
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FBFCF7' },
});