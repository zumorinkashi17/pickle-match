const swaggerJSDoc = require("swagger-jsdoc");

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "PickleMatch API",
      version: "1.0.0",
      description: "API documentation for PickleMatch - Pickleball Player Matching and Game Coordination System",
      contact: {
        name: "PickleMatch Team",
      },
    },
    servers: [
      {
        url: "http://localhost:5000/api",
        description: "Development server",
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
      schemas: {
        User: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            display_name: { type: "string" },
            email: { type: "string", format: "email" },
            role: { type: "string", enum: ["player", "organizer", "admin"] },
            skill_level: { type: "string", enum: ["beginner", "intermediate", "advanced", "expert"] },
            is_active: { type: "boolean" },
            profile_image: { type: "string" },
            general_location: { type: "string" },
            bio: { type: "string" },
            preferred_playing_times: { type: "array", items: { type: "string" } },
            created_at: { type: "string", format: "date-time" },
            updated_at: { type: "string", format: "date-time" },
          },
        },
        Venue: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            venue_name: { type: "string" },
            address: { type: "string" },
            city_or_area: { type: "string" },
            description: { type: "string" },
            contact_information: { type: "string" },
            website_url: { type: "string" },
            is_active: { type: "boolean" },
            created_at: { type: "string", format: "date-time" },
            updated_at: { type: "string", format: "date-time" },
          },
        },
        Session: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            organizer_id: { type: "string", format: "uuid" },
            venue_id: { type: "string", format: "uuid" },
            session_title: { type: "string" },
            description: { type: "string" },
            session_date: { type: "string", format: "date" },
            start_time: { type: "string" },
            end_time: { type: "string" },
            playing_format: { type: "string", enum: ["singles", "doubles"] },
            skill_level: { type: "string", enum: ["beginner", "intermediate", "advanced", "expert", "all"] },
            max_players: { type: "integer" },
            estimated_cost_per_player: { type: "number" },
            status: { type: "string", enum: ["draft", "published", "full", "completed", "cancelled"] },
            cancellation_reason: { type: "string" },
            created_at: { type: "string", format: "date-time" },
            updated_at: { type: "string", format: "date-time" },
            confirmed_count: { type: "integer" },
            open_slots: { type: "integer" },
            user_participation: {
              type: "object",
              properties: {
                status: { type: "string" },
                requested_at: { type: "string", format: "date-time" },
              },
            },
          },
        },
        SessionParticipant: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            session_id: { type: "string", format: "uuid" },
            user_id: { type: "string", format: "uuid" },
            status: { type: "string", enum: ["pending", "approved", "rejected", "cancelled", "waitlisted"] },
            requested_at: { type: "string", format: "date-time" },
            reviewed_by: { type: "string", format: "uuid" },
            reviewed_at: { type: "string", format: "date-time" },
            cancelled_at: { type: "string", format: "date-time" },
          },
        },
        Notification: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            user_id: { type: "string", format: "uuid" },
            title: { type: "string" },
            message: { type: "string" },
            is_read: { type: "boolean" },
            related_session_id: { type: "string", format: "uuid" },
            created_at: { type: "string", format: "date-time" },
            read_at: { type: "string", format: "date-time" },
          },
        },
        Review: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            session_id: { type: "string", format: "uuid" },
            reviewer_id: { type: "string", format: "uuid" },
            reviewed_user_id: { type: "string", format: "uuid" },
            rating: { type: "integer", minimum: 1, maximum: 5 },
            comment: { type: "string" },
            created_at: { type: "string", format: "date-time" },
            updated_at: { type: "string", format: "date-time" },
          },
        },
        Report: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            reporter_id: { type: "string", format: "uuid" },
            reported_user_id: { type: "string", format: "uuid" },
            session_id: { type: "string", format: "uuid" },
            reason: { type: "string" },
            description: { type: "string" },
            status: { type: "string", enum: ["pending", "investigating", "resolved", "dismissed"] },
            reviewed_by: { type: "string", format: "uuid" },
            reviewed_at: { type: "string", format: "date-time" },
            resolution_notes: { type: "string" },
            created_at: { type: "string", format: "date-time" },
            updated_at: { type: "string", format: "date-time" },
          },
        },
        Error: {
          type: "object",
          properties: {
            success: { type: "boolean", example: false },
            message: { type: "string" },
            errors: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  field: { type: "string" },
                  message: { type: "string" },
                },
              },
            },
          },
        },
        Pagination: {
          type: "object",
          properties: {
            total: { type: "integer" },
            page: { type: "integer" },
            limit: { type: "integer" },
            totalPages: { type: "integer" },
          },
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: ["./src/routes/*.js"],
};

const swaggerSpec = swaggerJSDoc(options);

module.exports = swaggerSpec;