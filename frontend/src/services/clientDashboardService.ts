
import api from "./api";

/* ==========================================
   TYPES
========================================== */

export type ProjectStatus =
   | "pending"
   | "planning"
   | "in-progress"
   | "on-hold"
   | "completed"
   | "cancelled";

export interface ClientProject {
   _id: string;
   name: string;
   description?: string;
   category?: string;
   status: ProjectStatus;
   priority?: "low" | "medium" | "high" | "urgent";
   progress?: number;
   budget?: number;
   currency?: string;
   startDate?: string | null;
   deadline?: string | null;
   technologies?: string[];
   liveUrl?: string;
   repositoryUrl?: string;
   createdAt?: string;
   updatedAt?: string;
}

export interface ClientProjectSummary {
   total: number;
   pending: number;
   planning: number;
   inProgress: number;
   onHold: number;
   completed: number;
   cancelled: number;
}

export interface ClientNotification {
   _id: string;
   title: string;
   message: string;
   type?: string;
   channel?: string;
   status?: string;
   isRead: boolean;
   createdAt?: string;
   actionUrl?: string;
}

export interface ProjectPagination {
   page?: number;
   limit?: number;
   total?: number;
   totalPages?: number;
}

export interface ClientProjectsResult {
   projects: ClientProject[];
   pagination?: ProjectPagination;
}

/* ==========================================
   API RESPONSE TYPES
========================================== */

interface ApiEnvelope<T> {
   success?: boolean;
   message?: string;
   data?: T;
}

interface ProjectsPayload {
   projects?: ClientProject[];
   pagination?: ProjectPagination;
}

interface SingleProjectPayload {
   project?: ClientProject;
}

interface NotificationsPayload {
   notifications?: ClientNotification[];
   items?: ClientNotification[];
}

/* ==========================================
   RESPONSE HELPER
========================================== */

function getResponseData<T>(response: unknown): T {
   if (
      typeof response === "object" &&
      response !== null &&
      "data" in response
   ) {
      return (response as ApiEnvelope<T>).data as T;
   }

   return response as T;
}

/* ==========================================
   GET CLIENT PROJECTS
   GET /api/v1/client/projects
========================================== */

export async function getMyProjects(
   params: {
      page?: number;
      limit?: number;
   } = {}
): Promise<ClientProject[]> {
   const page = params.page ?? 1;
   const limit = params.limit ?? 5;

   const response = await api.get<
      ApiEnvelope<ProjectsPayload | ClientProject[]>
   >(`/client/projects?page=${page}&limit=${limit}`);

   const data = getResponseData<
      ProjectsPayload | ClientProject[]
   >(response);

   if (Array.isArray(data)) {
      return data;
   }

   return data?.projects ?? [];
}

/* ==========================================
   GET PROJECTS WITH PAGINATION
========================================== */

export async function getMyProjectsWithPagination(
   params: {
      page?: number;
      limit?: number;
   } = {}
): Promise<ClientProjectsResult> {
   const page = params.page ?? 1;
   const limit = params.limit ?? 10;

   const response = await api.get<
      ApiEnvelope<ProjectsPayload | ClientProject[]>
   >(`/client/projects?page=${page}&limit=${limit}`);

   const data = getResponseData<
      ProjectsPayload | ClientProject[]
   >(response);

   if (Array.isArray(data)) {
      return { projects: data };
   }

   return {
      projects: data?.projects ?? [],
      pagination: data?.pagination,
   };
}

/* ==========================================
   GET PROJECT SUMMARY
========================================== */

export async function getMyProjectSummary(): Promise<ClientProjectSummary> {
   const response = await api.get<
      ApiEnvelope<ClientProjectSummary>
   >("/client/projects/summary");

   return getResponseData<ClientProjectSummary>(response);
}

/* ==========================================
   GET SINGLE PROJECT
========================================== */

export async function getMyProjectById(
   projectId: string
): Promise<ClientProject> {
   if (!projectId?.trim()) {
      throw new Error("Project ID is required.");
   }

   const response = await api.get<
      ApiEnvelope<SingleProjectPayload | ClientProject>
   >(`/client/projects/${encodeURIComponent(projectId)}`);

   const data = getResponseData<
      SingleProjectPayload | ClientProject
   >(response);

   let project: ClientProject | undefined;

   if (
      typeof data === "object" &&
      data !== null &&
      "project" in data
   ) {
      project = (data as SingleProjectPayload).project;
   } else {
      project = data as ClientProject;
   }

   if (!project || !project._id) {
      throw new Error("Project not found.");
   }

   return project;
}

/* ==========================================
   GET CLIENT NOTIFICATIONS
========================================== */

export async function getMyNotifications(): Promise<ClientNotification[]> {
   const response = await api.get<
      ApiEnvelope<NotificationsPayload | ClientNotification[]>
   >("/notifications");

   const data = getResponseData<
      NotificationsPayload | ClientNotification[]
   >(response);

   if (Array.isArray(data)) {
      return data;
   }

   if (
      data &&
      "notifications" in data &&
      Array.isArray(data.notifications)
   ) {
      return data.notifications;
   }

   if (
      data &&
      "items" in data &&
      Array.isArray(data.items)
   ) {
      return data.items;
   }

   return [];
}

/* ==========================================
   MARK SINGLE NOTIFICATION AS READ
========================================== */

export async function markMyNotificationAsRead(
   notificationId: string
) {
   if (!notificationId?.trim()) {
      throw new Error("Notification ID is required.");
   }

   return api.patch(
      `/notifications/${encodeURIComponent(notificationId)}/read`
   );
}

/* ==========================================
   MARK ALL NOTIFICATIONS AS READ
========================================== */

export async function markAllMyNotificationsAsRead() {
   return api.patch("/notifications/read-all");
}

/* ==========================================
   DELETE NOTIFICATION
========================================== */

export async function deleteMyNotification(
   notificationId: string
) {
   if (!notificationId?.trim()) {
      throw new Error("Notification ID is required.");
   }

   return api.delete(
      `/notifications/${encodeURIComponent(notificationId)}`
   );
}
