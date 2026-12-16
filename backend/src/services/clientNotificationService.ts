import { Types } from "mongoose";
import Notification from "../models/Notification.js";
import User from "../models/User.js";
import { sendEmail } from "./emailService.js";

interface ClientNotificationInput {
   clientId: string;
   title: string;
   message: string;
   type?: "general" | "project" | "invoice" | "payment" |
   "subscription" | "support" | "system" | "security";
   actionUrl?: string;
   relatedId?: string;
}

export async function notifyClient({
   clientId,
   title,
   message,
   type = "project",
   actionUrl = "/client/projects",
   relatedId,
}: ClientNotificationInput): Promise<void> {
   try {
      if (!Types.ObjectId.isValid(clientId)) return;

      const client = await User.findOne({
         _id: clientId,
         role: "client",
         status: "active",
      }).select("_id email firstName lastName");

      if (!client) return;

      // Save notification for client dashboard.
      await Notification.create({
         recipient: client._id,
         title,
         message,
         type,
         channel: "in_app",
         status: "sent",
         isRead: false,
         sentAt: new Date(),
         recipientEmail: client.email,
         actionUrl,
         relatedModel: relatedId ? "Project" : undefined,
         relatedId: relatedId
            ? new Types.ObjectId(relatedId)
            : null,
      });

      // Send email separately. Email failure won't undo the
      // notification saved in the client dashboard.
      const name = [client.firstName, client.lastName]
         .filter(Boolean)
         .join(" ") || "Client";

      await sendEmail({
         to: client.email,
         subject: `${title} | FactorialCube`,
         text: `Hello ${name},\n\n${message}\n\nRegards,\nFactorialCube Team`,
         html: `
            <div style="font-family:Arial,sans-serif;background:#f7f2eb;padding:30px">
               <div style="max-width:600px;margin:auto;background:#ffffff;border-radius:14px;padding:30px">
                  <h2 style="color:#9b5e2e">FactorialCube</h2>
                  <p>Hello ${escapeHtml(name)},</p>
                  <h3>${escapeHtml(title)}</h3>
                  <p style="line-height:1.7;color:#51463d">
                     ${escapeHtml(message)}
                  </p>
                  <p style="margin-top:30px;color:#8b7765">
                     Regards,<br/>FactorialCube Team
                  </p>
               </div>
            </div>
         `,
      });
   } catch (error) {
      console.error("Client notification error:", error);
   }
}

function escapeHtml(value: string): string {
   return value.replace(/[&<>"']/g, (char) => {
      const entities: Record<string, string> = {
         "&": "&amp;",
         "<": "&lt;",
         ">": "&gt;",
         '"': "&quot;",
         "'": "&#39;",
      };

      return entities[char];
   });
}