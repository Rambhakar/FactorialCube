
import { Request, Response } from "express";
import Service from "../models/Service.js";

// CREATE SERVICE
export const createService = async (req: Request, res: Response) => {
   try {
      const {
         name,
         slug,
         category,
         description,
         price,
         currency = "INR",
         billingCycle = "one_time",
         features = [],
         status = "active",
         isFeatured = false,
         displayOrder = 0,
      } = req.body;

      if (!name || !category || !description || price === undefined) {
         return res.status(400).json({
            success: false,
            message: "Name, category, description and price are required",
         });
      }

      const serviceSlug =
         slug ||
         name
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "");

      const existingService = await Service.findOne({ slug: serviceSlug });

      if (existingService) {
         return res.status(409).json({
            success: false,
            message: "Service with this slug already exists",
         });
      }

      const service = await Service.create({
         name,
         slug: serviceSlug,
         category,
         description,
         price,
         currency,
         billingCycle,
         features,
         status,
         isFeatured,
         displayOrder,
      });

      return res.status(201).json({
         success: true,
         message: "Service created successfully",
         data: service,
      });
   } catch (error: any) {
      return res.status(500).json({
         success: false,
         message: error.message || "Failed to create service",
      });
   }
};

// GET ALL SERVICES (ADMIN)
export const getAllServices = async (req: Request, res: Response) => {
   try {
      const {
         search,
         category,
         status,
         page = "1",
         limit = "10",
      } = req.query;

      const pageNumber = Math.max(1, Number(page) || 1);
      const limitNumber = Math.max(1, Math.min(100, Number(limit) || 10));

      const filter: Record<string, any> = {};

      if (search) {
         filter.$or = [
            { name: { $regex: String(search), $options: "i" } },
            { description: { $regex: String(search), $options: "i" } },
            { category: { $regex: String(search), $options: "i" } },
         ];
      }

      if (category) filter.category = category;
      if (status) filter.status = status;

      const [services, total] = await Promise.all([
         Service.find(filter)
            .sort({ displayOrder: 1, createdAt: -1 })
            .skip((pageNumber - 1) * limitNumber)
            .limit(limitNumber),
         Service.countDocuments(filter),
      ]);

      return res.status(200).json({
         success: true,
         data: {
            services,
            pagination: {
               total,
               page: pageNumber,
               limit: limitNumber,
               totalPages: Math.ceil(total / limitNumber),
            },
         },
      });
   } catch (error: any) {
      return res.status(500).json({
         success: false,
         message: error.message || "Failed to fetch services",
      });
   }
};

// GET SERVICE BY ID (ADMIN)
export const getServiceById = async (req: Request, res: Response) => {
   try {
      const service = await Service.findById(req.params.serviceId);

      if (!service) {
         return res.status(404).json({
            success: false,
            message: "Service not found",
         });
      }

      return res.status(200).json({
         success: true,
         data: service,
      });
   } catch (error: any) {
      return res.status(500).json({
         success: false,
         message: error.message || "Failed to fetch service",
      });
   }
};

// UPDATE SERVICE
export const updateService = async (req: Request, res: Response) => {
   try {
      const updates = { ...req.body };

      delete updates._id;
      delete updates.createdAt;
      delete updates.updatedAt;

      if (updates.name && !updates.slug) {
         updates.slug = updates.name
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "");
      }

      const service = await Service.findByIdAndUpdate(
         req.params.serviceId,
         updates,
         {
            new: true,
            runValidators: true,
         }
      );

      if (!service) {
         return res.status(404).json({
            success: false,
            message: "Service not found",
         });
      }

      return res.status(200).json({
         success: true,
         message: "Service updated successfully",
         data: service,
      });
   } catch (error: any) {
      return res.status(500).json({
         success: false,
         message: error.message || "Failed to update service",
      });
   }
};

// UPDATE SERVICE STATUS
export const updateServiceStatus = async (req: Request, res: Response) => {
   try {
      const { status } = req.body;

      if (!["active", "inactive", "archived"].includes(status)) {
         return res.status(400).json({
            success: false,
            message: "Invalid service status",
         });
      }

      const service = await Service.findByIdAndUpdate(
         req.params.serviceId,
         { status },
         { new: true, runValidators: true }
      );

      if (!service) {
         return res.status(404).json({
            success: false,
            message: "Service not found",
         });
      }

      return res.status(200).json({
         success: true,
         message: "Service status updated successfully",
         data: service,
      });
   } catch (error: any) {
      return res.status(500).json({
         success: false,
         message: error.message || "Failed to update service status",
      });
   }
};

// DELETE SERVICE
export const deleteService = async (req: Request, res: Response) => {
   try {
      const service = await Service.findByIdAndDelete(req.params.serviceId);

      if (!service) {
         return res.status(404).json({
            success: false,
            message: "Service not found",
         });
      }

      return res.status(200).json({
         success: true,
         message: "Service deleted successfully",
      });
   } catch (error: any) {
      return res.status(500).json({
         success: false,
         message: error.message || "Failed to delete service",
      });
   }
};

// GET PUBLIC ACTIVE SERVICES
export const getPublicServices = async (res: Response) => {
   try {
      const services = await Service.find({ status: "active" }).sort({
         displayOrder: 1,
         createdAt: -1,
      });

      return res.status(200).json({
         success: true,
         data: { services },
      });
   } catch (error: any) {
      return res.status(500).json({
         success: false,
         message: error.message || "Failed to fetch public services",
      });
   }
};

// GET PUBLIC SERVICE BY SLUG
export const getPublicServiceBySlug = async (
   req: Request,
   res: Response
) => {
   try {
      const service = await Service.findOne({
         slug: req.params.slug,
         status: "active",
      });

      if (!service) {
         return res.status(404).json({
            success: false,
            message: "Service not found",
         });
      }

      return res.status(200).json({
         success: true,
         data: service,
      });
   } catch (error: any) {
      return res.status(500).json({
         success: false,
         message: error.message || "Failed to fetch service",
      });
   }
};
