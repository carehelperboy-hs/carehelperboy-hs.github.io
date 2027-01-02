/**
 * HelperBoy — Single Source of Truth for Business, Services & Locations
 *
 * Manage all business details, active/inactive services, and per-service
 * location availability in this file. If phone, email, WhatsApp, or the
 * currently active services change, also update the matching HTML fallbacks
 * so contact links and service cards still work when scripts fail.
 *
 * Independent Location Rules:
 * - Each service owns its own `locations` array.
 * - Adding a location to one service NEVER affects any other service.
 * - Only services with `status: "active"` are rendered on the website.
 * - Only locations with `status: "available"` are displayed as bookable.
 */

"use strict";

const businessConfig = {
  name: "HelperBoy",
  tagline: "Everyday Help, Made Easy.",
  email: "care.helperboy@gmail.com",
  phone: "+919588315759",
  whatsapp: "919588315759",
  city: "Hisar",
  state: "Haryana",
  country: "India",
  countryCode: "IN",
  websiteUrl: "https://www.helperboy.com/",
  social: {
    facebook: "https://www.facebook.com/care.helperboy",
    instagram: "https://www.instagram.com/care.helperboy",
  },
  defaultWhatsAppMessage:
    "Hello HelperBoy, I would like to know more about morning car cleaning in Sector 14, Hisar.",
};

const services = [
  {
    id: "car-cleaning",
    name: "Morning Car Cleaning",
    description:
      "Reliable morning exterior car cleaning at your doorstep using clean cloths, designed to fit smoothly into your daily routine.",
    category: "Vehicle Care",
    status: "active",
    highlights: [
      "Gentle exterior cleaning with microfiber cloths",
      "Cleaned right at your doorstep",
      "Ready before you head out",
    ],
    image: "assets/images/service-car-cleaning.webp",
    imageAlt:
      "HelperBoy team member wiping the exterior of a parked car with a clean cloth during morning doorstep car cleaning in Sector 14, Hisar",
    locations: [
      { name: "Sector 14", city: "Hisar", status: "available" },
    ],
  },
  {
    id: "cloth-ironing",
    name: "Cloth Ironing",
    description: "Convenient doorstep cloth ironing service for everyday wear.",
    category: "Home Services",
    status: "inactive",
    highlights: [
      "Doorstep pickup and delivery",
      "Careful pressing for daily garments",
      "Reliable turnaround times",
    ],
    locations: [
      { name: "Sector 14", city: "Hisar", status: "available" },
    ],
  },
];
