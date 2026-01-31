# FCM Push Notifications Integration - Complete Guide

A step-by-step guide to integrate Firebase Cloud Messaging (FCM) with iOS and Android for testing push notifications functionality.

## 📋 Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Prerequisites](#prerequisites)
- [Phase 1: Firebase Console Setup](#phase-1-firebase-console-setup)
- [Phase 2: Android Configuration](#phase-2-android-configuration)
- [Phase 3: iOS Configuration](#phase-3-ios-configuration)
- [Phase 4: Flutter Implementation](#phase-4-flutter-implementation)
- [Phase 5: Backend Setup (Cloud Functions)](#phase-5-backend-setup-cloud-functions)
- [Phase 6: Testing](#phase-6-testing)
- [Phase 7: Troubleshooting](#phase-7-troubleshooting)
- [Key Concepts](#key-concepts)
- [Next Steps](#next-steps)

---

## Overview

### What You'll Build

A Flutter app that can:
- Receive push notifications on both iOS and Android
- Handle foreground, background, and terminated state notifications
- Display local notifications with custom UI
- Send test notifications from a backend (Cloud Functions)

### Architecture Overview

```
┌─────────────────────────────────────────────────┐
│           Firebase Console                       │
│  (Project Setup, Service Accounts, APNs Keys)   │
└─────────────────┬───────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────┐
│        Firebase Cloud Messaging (FCM)           │
│     (Message Routing & Delivery Service)        │
└───────────┬─────────────────────┬───────────────┘
            │                     │
            ▼                     ▼
    ┌──────────────┐      ┌──────────────┐
    │   Android    │      │     iOS      │
    │   (FCM SDK)  │      │  (APNs+FCM)  │
    └──────────────┘      └──────────────┘
            │                     │
            └──────────┬──────────┘
                       ▼
            ┌─────────────────────┐
            │   Flutter App       │
            │ - Firebase Messaging│
            │ - Local Notifications│
            └─────────────────────┘
                       ▲
                       │
            ┌─────────────────────┐
            │  Cloud Functions    │
            │  (Backend/Trigger)  │
            └─────────────────────┘
```

### Key Components

1. **Firebase Project**: Central hub for configuration
2. **Android Setup**: Google Services JSON, Gradle configuration
3. **iOS Setup**: GoogleService-Info.plist, APNs certificates, Capabilities
4. **Flutter Code**: FCM initialization, token management, notification handlers
5. **Backend**: Cloud Functions to send notifications
6. **Local Notifications**: Display custom notifications when app is in foreground

---

## Prerequisites

- Flutter SDK installed
- Xcode (for iOS development)
- Android Studio (for Android development)
- Firebase account
- Apple Developer account (for iOS push notifications)
- Project created with: `flutter create fcm_push_demo --platforms android,ios`

### Dependencies (already in pubspec.yaml)

```yaml
dependencies:
  flutter:
    sdk: flutter
  firebase_core: ^2.24.2
  firebase_messaging: ^14.7.9
  flutter_local_notifications: ^16.3.0
  permission_handler: ^11.1.0
```

---

## Phase 1: Firebase Console Setup

### Step 1.1: Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click **"Add project"**
3. Enter project name: `fcm-push-demo`
4. Disable Google Analytics (or enable if you want)
5. Click **"Create project"**

### Step 1.2: Add Android App

1. In Firebase Console, click **"Add app"** → **Android icon**
2. Fill in details:
   - **Android package name**: `com.example.fcmDemo` (must match your app)
   - **App nickname**: `FCM Push Demo Android` (optional)
   - **Debug signing certificate SHA-1**: Optional for now
3. Click **"Register app"**
4. **Download `google-services.json`**
5. Place it at: `android/app/google-services.json`

### Step 1.3: Add iOS App

1. Click **"Add app"** → **iOS icon**
2. Fill in details:
   - **iOS bundle ID**: `com.example.fcmPushDemo` (must match your app)
   - **App nickname**: `FCM Push Demo iOS` (optional)
   - **App Store ID**: Leave blank
3. Click **"Register app"**
4. **Download `GoogleService-Info.plist`**
5. Place it at: `ios/Runner/GoogleService-Info.plist` (via Xcode, not Finder)

---

## Phase 2: Android Configuration

### Step 2.1: Add Google Services Plugin

**File: `android/build.gradle.kts`**

Add the Google Services plugin to the plugins block:

```kotlin
plugins {
    id("com.google.gms.google-services") version "4.4.0" apply false
}

allprojects {
    repositories {
        google()
        mavenCentral()
    }
}
```

### Step 2.2: Configure App-Level Gradle

**File: `android/app/build.gradle.kts`**

Add the Google Services plugin:

```kotlin
plugins {
    id("com.android.application")
    id("kotlin-android")
    id("dev.flutter.flutter-gradle-plugin")
    id("com.google.gms.google-services")  // Add this line
}

// ... existing android configuration ...

dependencies {
    // Add Firebase Messaging dependency (optional, plugin handles it)
    implementation("com.google.firebase:firebase-messaging:23.4.0")
}
```

### Step 2.3: Update Android Manifest

**File: `android/app/src/main/AndroidManifest.xml`**

Add permissions and FCM configuration:

```xml
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <!-- Add these permissions -->
    <uses-permission android:name="android.permission.INTERNET"/>
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS"/>
    
    <application
        android:label="fcm_push_demo"
        android:name="${applicationName}"
        android:icon="@mipmap/ic_launcher">
        
        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:launchMode="singleTop"
            android:theme="@style/LaunchTheme"
            android:configChanges="orientation|keyboardHidden|keyboard|screenSize|smallestScreenSize|locale|layoutDirection|fontScale|screenLayout|density|uiMode"
            android:hardwareAccelerated="true"
            android:windowSoftInputMode="adjustResize">
            
            <meta-data
                android:name="io.flutter.embedding.android.NormalTheme"
                android:resource="@style/NormalTheme"/>
            
            <intent-filter>
                <action android:name="android.intent.action.MAIN"/>
                <category android:name="android.intent.category.LAUNCHER"/>
            </intent-filter>
            
            <!-- Handle notification clicks -->
            <intent-filter>
                <action android:name="FLUTTER_NOTIFICATION_CLICK" />
                <category android:name="android.intent.category.DEFAULT" />
            </intent-filter>
        </activity>

        <meta-data
            android:name="flutterEmbedding"
            android:value="2" />
        
        <!-- FCM default notification channel (important!) -->
        <meta-data
            android:name="com.google.firebase.messaging.default_notification_channel_id"
            android:value="high_importance_channel" />
    </application>
</manifest>
```

### Step 2.4: Verify Package Name

Ensure the package name in `android/app/build.gradle.kts` matches the one in `google-services.json`:

```kotlin
android {
    namespace = "com.example.fcmDemo"
    defaultConfig {
        applicationId = "com.example.fcmDemo"
        // ...
    }
}
```

---

## Phase 3: iOS Configuration

### Step 3.1: Add GoogleService-Info.plist

**IMPORTANT**: Must be added via Xcode, not Finder!

1. Open `ios/Runner.xcworkspace` in Xcode (not .xcodeproj)
2. Right-click on **Runner** folder in Project Navigator
3. Select **"Add Files to Runner..."**
4. Navigate to and select `GoogleService-Info.plist`
5. ✅ Check **"Copy items if needed"**
6. ✅ Check target **"Runner"**
7. Click **"Add"**

### Step 3.2: Enable Push Notifications Capability

1. In Xcode, select **Runner** project in navigator
2. Select **Runner** target
3. Go to **"Signing & Capabilities"** tab
4. Click **"+ Capability"** button
5. Add **"Push Notifications"**
6. Add **"Background Modes"**
   - ✅ Check **"Remote notifications"**

### Step 3.3: Update Info.plist

**File: `ios/Runner/Info.plist`**

Add before the closing `</dict>` tag:

```xml
<!-- Disable Firebase proxy to handle notifications manually -->
<key>FirebaseAppDelegateProxyEnabled</key>
<false/>

<!-- Enable background fetch for notifications -->
<key>UIBackgroundModes</key>
<array>
    <string>remote-notification</string>
</array>
```

### Step 3.4: Update AppDelegate.swift

**File: `ios/Runner/AppDelegate.swift`**

Replace the entire file content with:

```swift
import UIKit
import Flutter
import FirebaseCore
import FirebaseMessaging

@main
@objc class AppDelegate: FlutterAppDelegate {
  override func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?
  ) -> Bool {
    // Initialize Firebase
    FirebaseApp.configure()
    
    // Register for remote notifications
    if #available(iOS 10.0, *) {
      UNUserNotificationCenter.current().delegate = self
      let authOptions: UNAuthorizationOptions = [.alert, .badge, .sound]
      UNUserNotificationCenter.current().requestAuthorization(
        options: authOptions,
        completionHandler: { _, _ in }
      )
    } else {
      let settings: UIUserNotificationSettings =
        UIUserNotificationSettings(types: [.alert, .badge, .sound], categories: nil)
      application.registerUserNotificationSettings(settings)
    }

    application.registerForRemoteNotifications()
    
    GeneratedPluginRegistrant.register(with: self)
    return super.application(application, didFinishLaunchingWithOptions: launchOptions)
  }
  
  // Handle APNs token registration
  override func application(_ application: UIApplication, 
                            didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
    Messaging.messaging().apnsToken = deviceToken
  }
}
```

### Step 3.5: Update Podfile

**File: `ios/Podfile`**

Ensure minimum iOS version and add Firebase pods:

```ruby
platform :ios, '13.0'

# CocoaPods analytics sends network stats synchronously affecting flutter build latency.
ENV['COCOAPODS_DISABLE_STATS'] = 'true'

project 'Runner', {
  'Debug' => :debug,
  'Profile' => :release,
  'Release' => :release,
}

def flutter_root
  generated_xcode_build_settings_path = File.expand_path(File.join('..', 'Flutter', 'Generated.xcconfig'), __FILE__)
  unless File.exist?(generated_xcode_build_settings_path)
    raise "#{generated_xcode_build_settings_path} must exist. If you're running pod install manually, make sure flutter pub get is executed first"
  end

  File.foreach(generated_xcode_build_settings_path) do |line|
    matches = line.match(/FLUTTER_ROOT\=(.*)/)
    return matches[1].strip if matches
  end
  raise "FLUTTER_ROOT not found in #{generated_xcode_build_settings_path}. Try deleting Generated.xcconfig, then run flutter pub get"
end

require File.expand_path(File.join('packages', 'flutter_tools', 'bin', 'podhelper'), flutter_root)

flutter_ios_podfile_setup

target 'Runner' do
  use_frameworks!
  use_modular_headers!

  flutter_install_all_ios_pods File.dirname(File.realpath(__FILE__))
  
  # Firebase Messaging pod (usually auto-installed by FlutterFire)
  pod 'Firebase/Messaging'
end

post_install do |installer|
  installer.pods_project.targets.each do |target|
    flutter_additional_ios_build_settings(target)
    target.build_configurations.each do |config|
      config.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = '13.0'
    end
  end
end
```

Then run:

```bash
cd ios
pod install
cd ..
```

### Step 3.6: Setup APNs Authentication Key

**CRITICAL FOR iOS PUSH NOTIFICATIONS**

#### Generate APNs Key

1. Go to [Apple Developer Account](https://developer.apple.com/account/)
2. Navigate to **Certificates, Identifiers & Profiles** → **Keys**
3. Click **"+"** to create new key
4. Name: `FCM Push Key`
5. ✅ Check **"Apple Push Notifications service (APNs)"**
6. Click **"Continue"** → **"Register"**
7. **Download the .p8 file** (⚠️ you can only download once!)
8. Note the **Key ID** displayed

#### Upload to Firebase

1. Firebase Console → **Project Settings** → **Cloud Messaging** tab
2. Scroll to **iOS app configuration**
3. Under **APNs Authentication Key**, click **"Upload"**
4. Upload the `.p8` file
5. Enter **Key ID** (from step 8 above)
6. Enter **Team ID** (found in Apple Developer Account membership details)
7. Click **"Upload"**

---

## Phase 4: Flutter Implementation

### Step 4.1: Create Notification Service

**File: `lib/services/notification_service.dart`**

Create a singleton service to manage all FCM functionality:

```dart
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/material.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:permission_handler/permission_handler.dart';

/// Top-level function for background messages
/// MUST be top-level (not in a class) and annotated with @pragma
@pragma('vm:entry-point')
Future<void> firebaseMessagingBackgroundHandler(RemoteMessage message) async {
  debugPrint('Handling background message: ${message.messageId}');
  debugPrint('Title: ${message.notification?.title}');
  debugPrint('Body: ${message.notification?.body}');
  debugPrint('Data: ${message.data}');
}

/// Singleton service for managing Firebase Cloud Messaging
class NotificationService {
  static final NotificationService _instance = NotificationService._internal();
  factory NotificationService() => _instance;
  NotificationService._internal();

  final FirebaseMessaging _fcm = FirebaseMessaging.instance;
  final FlutterLocalNotificationsPlugin _localNotifications = 
      FlutterLocalNotificationsPlugin();

  String? _fcmToken;
  String? get fcmToken => _fcmToken;

  /// Initialize FCM and local notifications
  Future<void> initialize() async {
    // 1. Request notification permissions
    await _requestPermissions();

    // 2. Configure Firebase Messaging
    await _configureFCM();

    // 3. Setup local notifications
    await _setupLocalNotifications();

    // 4. Get FCM token
    _fcmToken = await _fcm.getToken();
    debugPrint('📱 FCM Token: $_fcmToken');

    // 5. Listen to token refresh
    _fcm.onTokenRefresh.listen((token) {
      _fcmToken = token;
      debugPrint('🔄 FCM Token refreshed: $token');
      // TODO: Send new token to your backend
    });

    // 6. Setup message handlers
    _setupMessageHandlers();
  }

  /// Request notification permissions for iOS and Android 13+
  Future<void> _requestPermissions() async {
    // Request iOS permissions
    NotificationSettings settings = await _fcm.requestPermission(
      alert: true,
      badge: true,
      sound: true,
      provisional: false,
    );

    debugPrint('User granted permission: ${settings.authorizationStatus}');

    // Request Android 13+ permission
    if (await Permission.notification.isDenied) {
      await Permission.notification.request();
    }
  }

  /// Configure Firebase Messaging settings
  Future<void> _configureFCM() async {
    // Set foreground notification presentation options (iOS)
    await _fcm.setForegroundNotificationPresentationOptions(
      alert: true,
      badge: true,
      sound: true,
    );
  }

  /// Setup local notifications for displaying custom notifications
  Future<void> _setupLocalNotifications() async {
    // Android initialization settings
    const androidSettings = AndroidInitializationSettings('@mipmap/ic_launcher');
    
    // iOS initialization settings
    const iosSettings = DarwinInitializationSettings(
      requestAlertPermission: true,
      requestBadgePermission: true,
      requestSoundPermission: true,
    );

    const initSettings = InitializationSettings(
      android: androidSettings,
      iOS: iosSettings,
    );

    await _localNotifications.initialize(
      initSettings,
      onDidReceiveNotificationResponse: _onNotificationTapped,
    );

    // Create Android notification channel
    // This must match the channel ID in AndroidManifest.xml
    const androidChannel = AndroidNotificationChannel(
      'high_importance_channel',
      'High Importance Notifications',
      description: 'This channel is used for important notifications',
      importance: Importance.high,
    );

    await _localNotifications
        .resolvePlatformSpecificImplementation<
            AndroidFlutterLocalNotificationsPlugin>()
        ?.createNotificationChannel(androidChannel);
  }

  /// Setup handlers for different notification states
  void _setupMessageHandlers() {
    // FOREGROUND: When app is open and visible
    FirebaseMessaging.onMessage.listen((RemoteMessage message) {
      debugPrint('📨 Foreground message received');
      debugPrint('Title: ${message.notification?.title}');
      debugPrint('Body: ${message.notification?.body}');
      debugPrint('Data: ${message.data}');

      // Show local notification when app is in foreground
      _showLocalNotification(message);
    });

    // BACKGROUND: App is in background, notification tapped
    FirebaseMessaging.onMessageOpenedApp.listen((RemoteMessage message) {
      debugPrint('🔔 Notification tapped (background)');
      debugPrint('Data: ${message.data}');
      _handleNotificationTap(message.data);
    });

    // TERMINATED: App was completely closed, opened via notification
    _fcm.getInitialMessage().then((RemoteMessage? message) {
      if (message != null) {
        debugPrint('🔔 Notification tapped (terminated)');
        debugPrint('Data: ${message.data}');
        _handleNotificationTap(message.data);
      }
    });
  }

  /// Display local notification when app is in foreground
  Future<void> _showLocalNotification(RemoteMessage message) async {
    final notification = message.notification;
    final android = message.notification?.android;

    if (notification != null) {
      await _localNotifications.show(
        notification.hashCode,
        notification.title,
        notification.body,
        NotificationDetails(
          android: AndroidNotificationDetails(
            'high_importance_channel',
            'High Importance Notifications',
            channelDescription: 'This channel is used for important notifications',
            importance: Importance.high,
            priority: Priority.high,
            icon: android?.smallIcon ?? '@mipmap/ic_launcher',
          ),
          iOS: const DarwinNotificationDetails(
            presentAlert: true,
            presentBadge: true,
            presentSound: true,
          ),
        ),
        payload: message.data.toString(),
      );
    }
  }

  /// Handle local notification tap
  void _onNotificationTapped(NotificationResponse response) {
    debugPrint('🔔 Local notification tapped');
    debugPrint('Payload: ${response.payload}');
  }

  /// Handle notification tap with navigation
  void _handleNotificationTap(Map<String, dynamic> data) {
    debugPrint('Handling notification tap with data: $data');
    
    // Example: Navigate to specific screen based on data
    // if (data.containsKey('screen')) {
    //   Navigator.pushNamed(context, data['screen']);
    // }
  }

  /// Subscribe to a topic to receive broadcast messages
  Future<void> subscribeToTopic(String topic) async {
    await _fcm.subscribeToTopic(topic);
    debugPrint('✅ Subscribed to topic: $topic');
  }

  /// Unsubscribe from a topic
  Future<void> unsubscribeFromTopic(String topic) async {
    await _fcm.unsubscribeFromTopic(topic);
    debugPrint('❌ Unsubscribed from topic: $topic');
  }
}
```

### Step 4.2: Update Main App

**File: `lib/main.dart`**

Initialize Firebase and the notification service:

```dart
import 'package:flutter/material.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'services/notification_service.dart';

void main() async {
  // Ensure Flutter is initialized
  WidgetsFlutterBinding.ensureInitialized();
  
  // Initialize Firebase
  await Firebase.initializeApp();
  
  // Register background message handler (must be top-level function)
  FirebaseMessaging.onBackgroundMessage(firebaseMessagingBackgroundHandler);
  
  // Initialize notification service
  await NotificationService().initialize();
  
  runApp(const MyApp());
}

class MyApp extends StatelessWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'FCM Push Demo',
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: Colors.deepPurple),
        useMaterial3: true,
      ),
      home: const HomePage(),
    );
  }
}

class HomePage extends StatefulWidget {
  const HomePage({super.key});

  @override
  State<HomePage> createState() => _HomePageState();
}

class _HomePageState extends State<HomePage> {
  final NotificationService _notificationService = NotificationService();
  String? _fcmToken;

  @override
  void initState() {
    super.initState();
    _loadFCMToken();
  }

  void _loadFCMToken() {
    setState(() {
      _fcmToken = _notificationService.fcmToken;
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('FCM Push Demo'),
        backgroundColor: Theme.of(context).colorScheme.inversePrimary,
      ),
      body: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // FCM Token Display
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16.0),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'FCM Token:',
                      style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 8),
                    SelectableText(
                      _fcmToken ?? 'Loading...',
                      style: const TextStyle(fontSize: 12),
                    ),
                    const SizedBox(height: 8),
                    ElevatedButton.icon(
                      onPressed: _loadFCMToken,
                      icon: const Icon(Icons.refresh),
                      label: const Text('Refresh Token'),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 16),
            
            // Topic Subscriptions
            const Text(
              'Topic Subscriptions:',
              style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 8),
            ElevatedButton(
              onPressed: () async {
                await _notificationService.subscribeToTopic('general');
                _showSnackBar('Subscribed to "general" topic');
              },
              child: const Text('Subscribe to "general"'),
            ),
            ElevatedButton(
              onPressed: () async {
                await _notificationService.unsubscribeFromTopic('general');
                _showSnackBar('Unsubscribed from "general" topic');
              },
              child: const Text('Unsubscribe from "general"'),
            ),
            
            const SizedBox(height: 16),
            const Divider(),
            
            // Testing Instructions
            const Text(
              '💡 How to test:',
              style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 8),
            const Text(
              '1. Copy the FCM token above\n'
              '2. Use Firebase Console "Cloud Messaging" or Cloud Functions\n'
              '3. Send a test notification\n'
              '4. Test in foreground, background, and terminated states',
              style: TextStyle(fontSize: 14),
            ),
          ],
        ),
      ),
    );
  }

  void _showSnackBar(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(message)),
    );
  }
}
```

---

## Phase 5: Backend Setup (Cloud Functions)

### Step 5.1: Initialize Firebase Functions

```bash
# Install Firebase CLI globally (if not already installed)
npm install -g firebase-tools

# Login to Firebase
firebase login

# Initialize Functions in your project root
cd /Users/shamanth/fcm-push-demo
firebase init functions

# During initialization, select:
# - Use existing project: fcm-push-demo
# - Language: TypeScript (recommended) or JavaScript
# - ESLint: Yes
# - Install dependencies: Yes
```

This will create a `functions` directory with the following structure:

```
functions/
├── src/
│   └── index.ts
├── package.json
└── tsconfig.json
```

### Step 5.2: Create Notification Functions

**File: `functions/src/index.ts`**

```typescript
import * as functions from "firebase-functions";
import * as admin from "firebase-admin";

// Initialize Firebase Admin
admin.initializeApp();

/**
 * Send notification to a specific device token
 * 
 * Usage:
 * POST https://your-region-your-project.cloudfunctions.net/sendNotificationToToken
 * Body: {
 *   "token": "device_fcm_token",
 *   "title": "Notification Title",
 *   "body": "Notification Body",
 *   "data": { "key": "value" }
 * }
 */
export const sendNotificationToToken = functions.https.onRequest(
  async (req, res) => {
    const {token, title, body, data} = req.body;

    if (!token) {
      res.status(400).send("Token is required");
      return;
    }

    const message: admin.messaging.Message = {
      notification: {
        title: title || "Test Notification",
        body: body || "This is a test notification",
      },
      data: data || {},
      token: token,
      android: {
        priority: "high",
        notification: {
          channelId: "high_importance_channel",
          sound: "default",
        },
      },
      apns: {
        payload: {
          aps: {
            sound: "default",
            badge: 1,
          },
        },
      },
    };

    try {
      const response = await admin.messaging().send(message);
      console.log("Successfully sent message:", response);
      res.status(200).json({
        success: true,
        messageId: response,
      });
    } catch (error) {
      console.error("Error sending message:", error);
      res.status(500).json({
        success: false,
        error: error,
      });
    }
  }
);

/**
 * Send notification to a topic
 * All devices subscribed to the topic will receive this notification
 * 
 * Usage:
 * POST https://your-region-your-project.cloudfunctions.net/sendNotificationToTopic
 * Body: {
 *   "topic": "general",
 *   "title": "Notification Title",
 *   "body": "Notification Body",
 *   "data": { "key": "value" }
 * }
 */
export const sendNotificationToTopic = functions.https.onRequest(
  async (req, res) => {
    const {topic, title, body, data} = req.body;

    if (!topic) {
      res.status(400).send("Topic is required");
      return;
    }

    const message: admin.messaging.Message = {
      notification: {
        title: title || "Topic Notification",
        body: body || "This is sent to a topic",
      },
      data: data || {},
      topic: topic,
      android: {
        priority: "high",
        notification: {
          channelId: "high_importance_channel",
          sound: "default",
        },
      },
      apns: {
        payload: {
          aps: {
            sound: "default",
          },
        },
      },
    };

    try {
      const response = await admin.messaging().send(message);
      console.log("Successfully sent message to topic:", response);
      res.status(200).json({
        success: true,
        messageId: response,
      });
    } catch (error) {
      console.error("Error sending message:", error);
      res.status(500).json({
        success: false,
        error: error,
      });
    }
  }
);

/**
 * Example: Scheduled notification
 * Sends a notification every day at 9 AM
 * 
 * Requires Firebase Blaze plan (pay-as-you-go)
 */
export const scheduledNotification = functions.pubsub
  .schedule("0 9 * * *") // Cron expression: every day at 9 AM
  .timeZone("America/Los_Angeles")
  .onRun(async (context) => {
    const message: admin.messaging.Message = {
      notification: {
        title: "Good Morning!",
        body: "Time to check your app",
      },
      topic: "general",
    };

    try {
      const response = await admin.messaging().send(message);
      console.log("Scheduled message sent:", response);
    } catch (error) {
      console.error("Error sending scheduled message:", error);
    }
  });

/**
 * Example: Trigger notification on Firestore write
 * Sends notification when a new document is created
 */
export const onNewDocument = functions.firestore
  .document("notifications/{docId}")
  .onCreate(async (snap, context) => {
    const data = snap.data();
    
    const message: admin.messaging.Message = {
      notification: {
        title: data.title || "New Notification",
        body: data.body || "You have a new update",
      },
      token: data.token, // Token stored in Firestore document
    };

    try {
      const response = await admin.messaging().send(message);
      console.log("Notification sent from Firestore trigger:", response);
    } catch (error) {
      console.error("Error sending notification:", error);
    }
  });
```

### Step 5.3: Deploy Functions

```bash
# Navigate to functions directory and build
cd functions
npm run build

# Deploy functions from project root
cd ..
firebase deploy --only functions
```

After deployment, you'll receive URLs like:
```
✔  functions[sendNotificationToToken(us-central1)] https://us-central1-fcm-push-demo.cloudfunctions.net/sendNotificationToToken
✔  functions[sendNotificationToTopic(us-central1)] https://us-central1-fcm-push-demo.cloudfunctions.net/sendNotificationToTopic
```

### Step 5.4: Test Cloud Functions

**Using cURL:**

```bash
# Set your FCM token (get from the app)
FCM_TOKEN="your_device_token_here"

# Send to specific device
curl -X POST \
  https://us-central1-fcm-push-demo.cloudfunctions.net/sendNotificationToToken \
  -H "Content-Type: application/json" \
  -d '{
    "token": "'$FCM_TOKEN'",
    "title": "Hello from Cloud Functions!",
    "body": "This is a test notification",
    "data": {
      "screen": "details",
      "id": "123"
    }
  }'

# Send to topic
curl -X POST \
  https://us-central1-fcm-push-demo.cloudfunctions.net/sendNotificationToTopic \
  -H "Content-Type: application/json" \
  -d '{
    "topic": "general",
    "title": "Topic Notification",
    "body": "Sent to all subscribers"
  }'
```

**Using Postman:**

1. Create new POST request
2. URL: `https://us-central1-fcm-push-demo.cloudfunctions.net/sendNotificationToToken`
3. Headers: `Content-Type: application/json`
4. Body (raw JSON):
   ```json
   {
     "token": "your_fcm_token",
     "title": "Test Notification",
     "body": "This is from Postman",
     "data": {
       "screen": "home"
     }
   }
   ```

---

## Phase 6: Testing

### Step 6.1: Test from Firebase Console (Easiest)

1. Go to Firebase Console → **Cloud Messaging**
2. Click **"Send your first message"** or **"New notification"**
3. Enter:
   - **Notification title**: "Test Notification"
   - **Notification text**: "Testing FCM"
4. Click **"Send test message"**
5. Paste your **FCM token** from the app
6. Click **"Test"**

### Step 6.2: Test with Cloud Functions

See [Step 5.4](#step-54-test-cloud-functions) above for cURL examples.

### Step 6.3: Test All App States

**FOREGROUND (App Open and Visible):**
- Send notification while app is on screen
- ✅ Should display local notification banner
- ✅ Check console logs for "📨 Foreground message received"
- ✅ Notification appears at top of screen

**BACKGROUND (App Minimized):**
- Press home button to minimize app
- Send notification
- ✅ Should appear in notification tray/center
- ✅ Tap notification → app opens with data
- ✅ Check console logs for "🔔 Notification tapped (background)"

**TERMINATED (App Completely Closed):**
- Force close the app (swipe away from recent apps)
- Send notification
- ✅ Should appear in notification tray/center
- ✅ Tap notification → app launches with data
- ✅ Check console logs for "🔔 Notification tapped (terminated)"

### Step 6.4: Test Notification Data

Send notification with custom data:

```json
{
  "token": "your_token",
  "title": "Test",
  "body": "Testing data payload",
  "data": {
    "screen": "profile",
    "user_id": "12345",
    "action": "view"
  }
}
```

Verify the data is logged in the console and can be used for navigation.

### Step 6.5: Test Topic Subscriptions

1. In app, click **"Subscribe to 'general'"**
2. Send notification to topic `general`
3. ✅ Should receive notification
4. Click **"Unsubscribe from 'general'"**
5. Send notification to topic `general` again
6. ✅ Should NOT receive notification

---

## Phase 7: Troubleshooting

### Android Issues

#### 1. "Default FirebaseApp is not initialized"

**Problem**: Firebase not initialized before use.

**Solution**:
- Ensure `google-services.json` is in `android/app/`
- Verify package name matches in JSON and `build.gradle.kts`
- Check `com.google.gms.google-services` plugin is applied
- Run `flutter clean && flutter pub get`

#### 2. Notifications Not Received

**Problem**: Notifications not appearing on device.

**Solution**:
- Check `POST_NOTIFICATIONS` permission (Android 13+)
- Verify notification channel is created with correct ID
- Ensure app isn't in battery optimization/doze mode
- Check device is connected to internet
- Verify FCM token is valid and not expired

#### 3. Build Errors with Gradle

**Problem**: Gradle build fails or hangs.

**Solution**:
```bash
cd android
./gradlew clean
./gradlew --stop
cd ..
flutter clean
flutter pub get
flutter run
```

#### 4. "MissingPluginException"

**Problem**: Flutter can't find native plugin.

**Solution**:
- Stop app completely
- Run `flutter clean`
- Run `flutter pub get`
- Rebuild app from scratch

### iOS Issues

#### 1. "No APNs Token" or Notifications Not Received

**Problem**: APNs not configured or token not registered.

**Solution**:
- Upload APNs authentication key (.p8) to Firebase Console
- Verify Bundle ID matches in Xcode and Firebase
- Check Push Notifications capability is enabled
- Verify Background Modes → Remote notifications is checked
- **Test on REAL device** (simulator doesn't support push)

#### 2. "FirebaseApp.configure() Must Be Called First"

**Problem**: Firebase not initialized in AppDelegate.

**Solution**:
- Ensure `FirebaseApp.configure()` is in `application(_:didFinishLaunchingWithOptions:)`
- Check `GoogleService-Info.plist` is added to Runner target
- Verify imports: `import FirebaseCore` and `import FirebaseMessaging`

#### 3. Build Errors with Pods

**Problem**: CocoaPods dependencies issue.

**Solution**:
```bash
cd ios
pod deintegrate
pod cache clean --all
pod install
cd ..
flutter clean
flutter run
```

#### 4. "GoogleService-Info.plist Not Found"

**Problem**: Plist file not properly added.

**Solution**:
- Must add via Xcode, not Finder
- Right-click Runner → Add Files to Runner
- Check "Copy items if needed"
- Ensure Runner target is selected

### General Issues

#### 1. Token Refresh Not Working

**Problem**: Token doesn't update after app reinstall.

**Solution**:
- Check `onTokenRefresh` listener is registered
- Implement backend to update token in database
- Handle token refresh in your server

#### 2. Notification Clicks Not Detected

**Problem**: Tapping notification doesn't trigger handlers.

**Solution**:
- Verify `onMessageOpenedApp` is set up
- Check `getInitialMessage()` is called
- Ensure intent filter is in AndroidManifest.xml
- iOS: Verify `FirebaseAppDelegateProxyEnabled` is false

#### 3. Background Handler Not Called

**Problem**: Background messages not processed.

**Solution**:
- Ensure handler is top-level function (not in class)
- Must have `@pragma('vm:entry-point')` annotation
- Registered before `runApp()` in main.dart
- Check it's not in try-catch that swallows errors

---

## Key Concepts

### FCM Token

- **What**: Unique identifier for each device installation
- **When it changes**: App reinstall, data cleared, token expires
- **Storage**: Should be stored on your backend for targeted messaging
- **Security**: Treat as sensitive data, don't expose publicly

### Message Types

**1. Notification Messages**
```json
{
  "notification": {
    "title": "Title",
    "body": "Body"
  },
  "token": "device_token"
}
```
- Automatically displayed by system
- Shows in notification tray
- Handled by OS when app is in background

**2. Data Messages**
```json
{
  "data": {
    "key": "value"
  },
  "token": "device_token"
}
```
- No automatic UI
- Always delivered to your app
- Must handle display manually

**3. Combined Messages**
```json
{
  "notification": {
    "title": "Title",
    "body": "Body"
  },
  "data": {
    "screen": "details"
  },
  "token": "device_token"
}
```
- Best of both worlds
- System shows notification
- Your app gets custom data

### Topics

- **Purpose**: Broadcast messages to multiple devices
- **Use Cases**: News updates, announcements, category-based notifications
- **Subscription**: `subscribeToTopic('topic_name')`
- **Sending**: Send to topic instead of individual tokens
- **Limitations**: No direct user targeting, all subscribers receive message

### Notification Priority

**High Priority**
- Delivered immediately
- Wakes device from doze mode
- Shows as heads-up notification
- Uses more battery

**Normal Priority**
- Delivered when device wakes
- More battery efficient
- Good for non-urgent messages

### Background Execution

- Background handler runs in separate isolate
- Limited execution time (~30 seconds)
- No UI access (can't show dialogs)
- Can process data, update local storage
- Must be top-level function

---

## Next Steps

### 1. Analytics Integration

Track notification effectiveness:
- Open rates
- Conversion rates
- User engagement

```dart
FirebaseAnalytics.instance.logEvent(
  name: 'notification_opened',
  parameters: {'screen': data['screen']},
);
```

### 2. Custom Notification Sounds

Add custom sound files:

**Android**: Place in `android/app/src/main/res/raw/`
**iOS**: Add to Xcode project

```dart
AndroidNotificationDetails(
  'channel_id',
  'Channel Name',
  sound: RawResourceAndroidNotificationSound('notification_sound'),
)
```

### 3. Rich Notifications

Add images:
```dart
AndroidNotificationDetails(
  'channel_id',
  'Channel Name',
  largeIcon: DrawableResourceAndroidBitmap('large_icon'),
  styleInformation: BigPictureStyleInformation(
    FilePathAndroidBitmap(imagePath),
  ),
)
```

### 4. Action Buttons

Add buttons to notifications:
```dart
AndroidNotificationDetails(
  'channel_id',
  'Channel Name',
  actions: [
    AndroidNotificationAction('reply', 'Reply'),
    AndroidNotificationAction('dismiss', 'Dismiss'),
  ],
)
```

### 5. Notification Grouping

Group related notifications:
```dart
AndroidNotificationDetails(
  'channel_id',
  'Channel Name',
  groupKey: 'messages',
)
```

### 6. User Preferences

Let users control notifications:
- Topic preferences
- Notification categories
- Do not disturb times
- Sound settings

### 7. Server-Side Token Management

Store tokens in database:
```typescript
// Firestore example
await admin.firestore().collection('tokens').doc(userId).set({
  token: fcmToken,
  platform: 'android',
  updatedAt: admin.firestore.FieldValue.serverTimestamp(),
});
```

### 8. A/B Testing

Test notification strategies:
- Different titles/bodies
- Send times
- Frequency
- Content styles

### 9. Deep Linking

Navigate to specific screens:
```dart
void _handleNotificationTap(Map<String, dynamic> data) {
  if (data.containsKey('screen')) {
    switch (data['screen']) {
      case 'profile':
        Navigator.push(context, ProfileScreen());
        break;
      case 'details':
        Navigator.push(context, DetailsScreen(id: data['id']));
        break;
    }
  }
}
```

### 10. Rate Limiting

Prevent notification spam:
- Implement server-side rate limiting
- Track send frequency per user
- Respect quiet hours

---

## Additional Resources

### Official Documentation

- [Firebase Cloud Messaging](https://firebase.google.com/docs/cloud-messaging)
- [FlutterFire Messaging](https://firebase.flutter.dev/docs/messaging/overview/)
- [APNs Overview](https://developer.apple.com/documentation/usernotifications)

### Testing Tools

- [Firebase Cloud Messaging Testing](https://console.firebase.google.com/project/_/notification)
- [Postman](https://www.postman.com/) for API testing
- [cURL](https://curl.se/) for command-line testing

### Debugging

- Check Firebase Console → Cloud Messaging → Reports
- Enable verbose logging: `FirebaseMessaging.instance.setAutoInitEnabled(true)`
- Use `adb logcat` for Android logs
- Use Xcode console for iOS logs

---

## Summary Checklist

### Firebase Console
- [ ] Firebase project created
- [ ] Android app registered with correct package name
- [ ] iOS app registered with correct bundle ID
- [ ] `google-services.json` downloaded and placed
- [ ] `GoogleService-Info.plist` downloaded and added via Xcode
- [ ] APNs authentication key uploaded (iOS)

### Android
- [ ] Google Services plugin added to `build.gradle.kts`
- [ ] Plugin applied in app-level `build.gradle.kts`
- [ ] Permissions added to AndroidManifest.xml
- [ ] Default notification channel configured
- [ ] Package name matches across all files

### iOS
- [ ] GoogleService-Info.plist added via Xcode
- [ ] Push Notifications capability enabled
- [ ] Background Modes (Remote notifications) enabled
- [ ] AppDelegate.swift updated with Firebase initialization
- [ ] APNs token handling implemented
- [ ] Podfile updated and `pod install` run
- [ ] Testing on REAL device (not simulator)

### Flutter
- [ ] Dependencies added to pubspec.yaml
- [ ] NotificationService created
- [ ] Background handler implemented as top-level function
- [ ] Firebase initialized in main.dart
- [ ] Notification permissions requested
- [ ] Message handlers set up for all states
- [ ] FCM token displayed and accessible

### Backend
- [ ] Firebase Functions initialized
- [ ] Cloud Functions created for sending notifications
- [ ] Functions deployed successfully
- [ ] Function URLs noted and accessible

### Testing
- [ ] Foreground notifications working
- [ ] Background notifications working
- [ ] Terminated state notifications working
- [ ] Notification clicks handled correctly
- [ ] Topic subscriptions working
- [ ] Custom data payloads received

---

**You're now ready to implement and test FCM push notifications!** 🎉

For questions or issues, refer to the [Troubleshooting](#phase-7-troubleshooting) section or check the official documentation.
