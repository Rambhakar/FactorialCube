
import { api } from "./api";

export type PortfolioStatus = "draft" | "published" | "archived";

export interface PortfolioProject {
   _id: string;
   title: string;
   slug: string;
   shortDescription: string;
   description: string;
   category: string;
   clientName?: string;
   thumbnail: string;
   images: string[];
   technologies: string[];
   liveUrl?: string;
   repositoryUrl?: string;
   projectDate?: string;
   completionDate?: string;
   status: PortfolioStatus;
   isFeatured: boolean;
   displayOrder: number;
   seoTitle?: string;
   seoDescription?: string;
   createdAt: string;
   updatedAt: string;
}

export interface PortfolioPayload {
   title: string;
   slug?: string;
   shortDescription: string;
   description: string;
   category: string;
   clientName?: string;
   thumbnail: string;
   images: string[];
   technologies: string[];
   liveUrl?: string;
   repositoryUrl?: string;
   projectDate?: string;
   completionDate?: string;
   status: PortfolioStatus;
   isFeatured: boolean;
   displayOrder: number;
   seoTitle?: string;
   seoDescription?: string;
}

interface ApiResponse<T> {
   success: boolean;
   message?: string;
   data: T;
}

interface PortfolioListData {
   projects: PortfolioProject[];
   pagination?: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
   };
}

const BASE = "/admin/portfolio";

const makeSlug = (value: string) =>
   value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

function cleanOptional(value?: string): string | undefined {
   const cleaned = value?.trim();
   return cleaned ? cleaned : undefined;
}

function preparePayload(payload: Partial<PortfolioPayload>) {
   return {
      ...payload,

      ...(payload.title !== undefined
         ? { title: payload.title.trim() }
         : {}),

      ...(payload.title
         ? { slug: cleanOptional(payload.slug) || makeSlug(payload.title) }
         : {}),

      ...(payload.shortDescription !== undefined
         ? { shortDescription: payload.shortDescription.trim() }
         : {}),

      ...(payload.description !== undefined
         ? { description: payload.description.trim() }
         : {}),

      ...(payload.category !== undefined
         ? { category: payload.category.trim() }
         : {}),

      ...(payload.clientName !== undefined
         ? { clientName: cleanOptional(payload.clientName) }
         : {}),

      ...(payload.thumbnail !== undefined
         ? { thumbnail: payload.thumbnail.trim() }
         : {}),

      ...(payload.images !== undefined
         ? {
            images: payload.images
               .map((image) => image.trim())
               .filter(Boolean),
         }
         : {}),

      ...(payload.technologies !== undefined
         ? {
            technologies: payload.technologies
               .map((technology) => technology.trim())
               .filter(Boolean),
         }
         : {}),

      ...(payload.liveUrl !== undefined
         ? { liveUrl: cleanOptional(payload.liveUrl) }
         : {}),

      ...(payload.repositoryUrl !== undefined
         ? { repositoryUrl: cleanOptional(payload.repositoryUrl) }
         : {}),

      ...(payload.projectDate !== undefined
         ? { projectDate: cleanOptional(payload.projectDate) }
         : {}),

      ...(payload.completionDate !== undefined
         ? { completionDate: cleanOptional(payload.completionDate) }
         : {}),

      ...(payload.seoTitle !== undefined
         ? { seoTitle: cleanOptional(payload.seoTitle) }
         : {}),

      ...(payload.seoDescription !== undefined
         ? { seoDescription: cleanOptional(payload.seoDescription) }
         : {}),
   };
}

export const adminPortfolioService = {
   async getAll(params?: {
      page?: number;
      limit?: number;
      status?: PortfolioStatus;
      category?: string;
   }): Promise<PortfolioListData> {
      const query = new URLSearchParams();

      if (params?.page) query.set("page", String(params.page));
      if (params?.limit) query.set("limit", String(params.limit));
      if (params?.status) query.set("status", params.status);
      if (params?.category) query.set("category", params.category);

      const endpoint = query.toString()
         ? `${BASE}?${query.toString()}`
         : BASE;

      const response = await api.get<ApiResponse<PortfolioListData>>(endpoint);

      return response.data;
   },

   async getById(id: string): Promise<PortfolioProject> {
      const response = await api.get<
         ApiResponse<{ project: PortfolioProject }>
      >(`${BASE}/${id}`);

      return response.data.project;
   },

   async create(payload: PortfolioPayload): Promise<PortfolioProject> {
      const data = preparePayload(payload);

      const response = await api.post<
         ApiResponse<{ portfolio: PortfolioProject }>
      >(BASE, data);

      return response.data.portfolio;
   },

   async update(
      id: string,
      payload: Partial<PortfolioPayload>
   ): Promise<PortfolioProject> {
      const data = preparePayload(payload);

      const response = await api.patch<
         ApiResponse<{ project: PortfolioProject }>
      >(`${BASE}/${id}`, data);

      return response.data.project;
   },

   async updateStatus(
      id: string,
      status: PortfolioStatus
   ): Promise<PortfolioProject> {
      const response = await api.patch<
         ApiResponse<{ project: PortfolioProject }>
      >(`${BASE}/${id}/status`, { status });

      return response.data.project;
   },

   async delete(id: string): Promise<void> {
      await api.delete(`${BASE}/${id}`);
   },
};

export default adminPortfolioService;
   