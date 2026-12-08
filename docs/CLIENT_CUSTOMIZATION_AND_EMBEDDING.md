# Client Customization & Chatbot Embedding Guide

## Onboarding a New Client Business
1. Insert a new row in `businesses` (or configure via **Dashboard → Settings**):
   - Set `name`, `industry`, `timezone`, `service_areas` (ZIP/postal codes), `ai_receptionist_name`, `ai_tone`, and `custom_instructions`.
2. Add the client's services in `services` (with durations and price ranges) and operating hours in `business_hours`.
3. Populate `knowledge_base` via **Dashboard → Knowledge Base**—changes take effect on the very next AI chat turn with zero code changes.

## Embedding the Chatbot on Any Website
Copy the snippet from **Dashboard → Integrations & Embed**:
```html
<script
  src="https://your-homeserve-domain.com/embed.js"
  data-business="comfortpro-home-services"
  data-color="#3B82F6"
  defer
></script>
```
Paste it before `</body>` on WordPress, Webflow, Shopify, or custom HTML sites. The widget renders a responsive floating button and loads `/embed/[slug]` inside an isolated iframe.
