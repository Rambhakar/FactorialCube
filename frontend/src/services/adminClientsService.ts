
import { api } from "./api";

export type ClientStatus = "active" | "pending" | "suspended";

export interface AdminClient {
   _id: string;
   id?: string;
   firstName: string;
   lastName: string;
   email: string;
   role: "client";
   status: ClientStatus;
   phone?: string;
   companyName?: string;
   avatarUrl?: string;
   lastLoginAt?: string;
   createdAt: string;
   updatedAt?: string;
}

export interface ClientsPagination {
   total: number;
   page: number;
   limit: number;
   totalPages: number;
   hasNextPage: boolean;
   hasPreviousPage: boolean;
}

interface ClientsListResponse {
   success: boolean;
   message: string;
   data: {
      clients: AdminClient[];
      pagination: ClientsPagination;
   };
}

interface ClientResponse {
   success: boolean;
   message: string;
   data: {
      client: AdminClient;
   };
}

export interface CreateClientPayload {
   firstName: string;
   lastName: string;
   email: string;
   password: string;
   phone?: string;
   companyName?: string;
   status: ClientStatus;
}

export const adminClientsService = {
   async getClients(params?: {
      search?: string;
      status?: ClientStatus;
      page?: number;
      limit?: number;
   }) {
      const query = new URLSearchParams();

      query.set("page", String(params?.page ?? 1));
      query.set("limit", String(params?.limit ?? 100));

      if (params?.search?.trim()) {
         query.set("search", params.search.trim());
      }

      if (params?.status) {
         query.set("status", params.status);
      }

      const response = await api.get<ClientsListResponse>(
         `/admin/clients?${query.toString()}`
      );

      return response.data;
   },

   async getClientById(clientId: string) {
      const response = await api.get<ClientResponse>(
         `/admin/clients/${clientId}`
      );

      return response.data.client;
   },

   async createClient(payload: CreateClientPayload) {
      const response = await api.post<ClientResponse>(
         "/admin/clients",
         payload
      );

      return response.data.client;
   },

   async updateClientStatus(clientId: string, status: ClientStatus) {
      const response = await api.patch<ClientResponse>(
         `/admin/clients/${clientId}/status`,
         { status }
      );

      return response.data.client;
   },
};

export default adminClientsService;
