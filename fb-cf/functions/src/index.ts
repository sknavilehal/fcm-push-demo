import * as functions from "firebase-functions";
import {scheduler} from "firebase-functions/v2";
import * as admin from "firebase-admin";

admin.initializeApp();

// Send notification to specific token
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

// Send notification to topic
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

// Scheduled notification (example)
export const scheduledNotification = scheduler.onSchedule(
  {
    schedule: "0 9 * * *", // Every day at 9 AM
    timeZone: "America/Los_Angeles",
  },
  async (event) => {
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
  }
);