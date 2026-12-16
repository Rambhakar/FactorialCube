
import { api } from "./api";

export type ProjectStatus =
   | "pending"
   | "planning"
   | "in-progress"
   | "on-hold"
   | "completed"
   | "cancelled";

export type ProjectPriority = "low" | "medium" | "high" | "urgent";

export interface ProjectClient {
   _id: string;
   firstName: string;
   lastName: string;
   email: string;
   companyName?: string;
}

export interface AdminProject {
   _id: string;
   name: string;
   description: string;
   client: ProjectClient | string;
   category?: string;
   budget: number;
   currency: string;
   priority: ProjectPriority;
   status: ProjectStatus;
   progress: number;
   startDate?: string | null;
   deadline?: string | null;
   technologies?: string[];
   liveUrl?: string | null;
   repositoryUrl?: string | null;
   createdAt: string;
   updatedAt?: string;
}

export interface ProjectPayload {
   name: string;
   description: string;
   clientId: string;
   category?: string;
   budget: number;
   currency: string;
   priority: ProjectPriority;
   status: ProjectStatus;
   progress: number;
   startDate?: string;
   deadline?: string;
   technologies: string[];
   liveUrl?: string;
   repositoryUrl?: string;
}

interface ProjectListResponse {
   success: boolean;
   message?: string;
   data: {
      projects: AdminProject[];
      pagination?: {
         total: number;
         page: number;
         limit: number;
         totalPages: number;
      };
   };
}

interface SingleProjectResponse {
   success: boolean;
   message?: string;
   data: {
      project: AdminProject;
   };
}

interface DeleteProjectResponse {
   success: boolean;
   message?: string;
}

export const adminProjectsService = {
   async getProjects(params?: {
      search?: string;
      status?: ProjectStatus;
      page?: number;
      limit?: number;
   }) {
      const query = new URLSearchParams();

      query.set("page", String(params?.page ?? 1));
      query.set("limit", String(params?.limit ?? 100));

      if (params?.status) query.set("status", params.status);

      const response = await api.get<ProjectListResponse>(
         `/admin/projects?${query.toString()}`
      );

      let projects = response.data.projects ?? [];

      if (params?.search?.trim()) {
         const search = params.search.trim().toLowerCase();

         projects = projects.filter((project) => {
            const client =
               typeof project.client === "object"
                  ? `${project.client.firstName} ${project.client.lastName} ${project.client.email}`
                  : "";

            return `${project.name} ${project.category ?? ""} ${client}`
               .toLowerCase()
               .includes(search);
         });
      }

      return {
         projects,
         pagination: response.data.pagination,
      };
   },

   async getProjectById(projectId: string) {
      const response = await api.get<SingleProjectResponse>(
         `/admin/projects/${projectId}`
      );

      return response.data.project;
   },

   async createProject(payload: ProjectPayload) {
      const response = await api.post<SingleProjectResponse>(
         "/admin/projects",
         payload
      );

      return response.data.project;
   },

   async updateProject(projectId: string, payload: Partial<ProjectPayload>) {
      const response = await api.patch<SingleProjectResponse>(
         `/admin/projects/${projectId}`,
         payload
      );

      return response.data.project;
   },

   async updateProjectStatus(projectId: string, status: ProjectStatus) {
      const response = await api.patch<SingleProjectResponse>(
         `/admin/projects/${projectId}/status`,
         { status }
      );

      return response.data.project;
   },

   async deleteProject(projectId: string) {
      return api.delete<DeleteProjectResponse>(
         `/admin/projects/${projectId}`
      );
   },
};

export default adminProjectsService;



