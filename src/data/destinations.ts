import type { StaticImageData } from "next/image";
import switzerland from "../../public/img/switzerland.jpg";
import japan from "../../public/img/japan.jpg";
import bali from "../../public/img/bali.jpg";
import morocco from "../../public/img/morocco.jpg";
import iceland from "../../public/img/iceland.jpg";
import italy from "../../public/img/italy.jpg";

export type Destination = {
  id: string;
  name: string;
  country: string;
  region: string;
  coords: string;
  image: StaticImageData;
  tagline: string;
  description: string;
  duration: string;
  nights: number;
  price: number;
  season: string;
  accent: string;
  highlights: string[];
  layout: "tall" | "wide" | "square" | "offset" | "portrait" | "landscape";
};

export const destinations: Destination[] = [
  {
    id: "switzerland",
    name: "Lauterbrunnen",
    country: "Switzerland",
    region: "Bernese Oberland",
    coords: "46.59° N, 7.90° E",
    image: switzerland,
    tagline: "Seventy-two waterfalls, one valley.",
    description:
      "Wake to cowbells and the roar of Staubbach Falls. Ride cogwheel trains above the cloud line, sleep in a 17th-century chalet and cross the Eiger's shadow on foot.",
    duration: "8 days",
    nights: 7,
    price: 4890,
    season: "Jun — Sep",
    accent: "#9cc0d6",
    highlights: ["Jungfraujoch at dawn", "Private chalet stay", "Glacier hike with a mountain guide"],
    layout: "tall",
  },
  {
    id: "japan",
    name: "Kyoto & Fuji",
    country: "Japan",
    region: "Kansai · Yamanashi",
    coords: "35.01° N, 135.76° E",
    image: japan,
    tagline: "Lanterns, cedar, silence.",
    description:
      "Walk Gion after the crowds have gone, take tea with a 15th-generation master, then trade the city for a ryokan on Lake Kawaguchi with Fuji in the window.",
    duration: "11 days",
    nights: 10,
    price: 6450,
    season: "Mar — May · Oct — Nov",
    accent: "#e46f5a",
    highlights: ["Private tea ceremony", "Ryokan with onsen", "Fushimi Inari before sunrise"],
    layout: "wide",
  },
  {
    id: "bali",
    name: "Ubud & Bedugul",
    country: "Indonesia",
    region: "Bali",
    coords: "8.27° S, 115.17° E",
    image: bali,
    tagline: "Temples floating on mist.",
    description:
      "From the water temple of Ulun Danu Beratan to jungle villas above the Ayung river — a slow loop through Bali's highlands, rice terraces and hidden coves.",
    duration: "9 days",
    nights: 8,
    price: 3290,
    season: "Apr — Oct",
    accent: "#8fb07a",
    highlights: ["Water purification ritual", "Jungle villa with private pool", "Sunrise trek on Mount Batur"],
    layout: "portrait",
  },
  {
    id: "morocco",
    name: "Atlas & Sahara",
    country: "Morocco",
    region: "Drâa-Tafilalet",
    coords: "31.10° N, 4.01° W",
    image: morocco,
    tagline: "Mud-brick kasbahs and endless dunes.",
    description:
      "Cross the High Atlas through Aït Benhaddou to the Erg Chebbi dunes. Camels at golden hour, a desert camp under more stars than you thought possible.",
    duration: "7 days",
    nights: 6,
    price: 2780,
    season: "Oct — Apr",
    accent: "#e8743b",
    highlights: ["Luxury desert camp", "Riad in the Marrakech medina", "Berber village lunch"],
    layout: "landscape",
  },
  {
    id: "iceland",
    name: "The Northern Edge",
    country: "Iceland",
    region: "Westfjords · Snæfellsnes",
    coords: "64.96° N, 19.02° W",
    image: iceland,
    tagline: "Where the sky catches fire.",
    description:
      "Chase the aurora from a glass-roofed lodge, soak in hidden geothermal pools and drive the black-sand coast where the North Atlantic meets lava fields.",
    duration: "6 days",
    nights: 5,
    price: 3950,
    season: "Sep — Mar",
    accent: "#58d3a4",
    highlights: ["Aurora photography night", "Ice cave expedition", "Private hot spring"],
    layout: "square",
  },
  {
    id: "italy",
    name: "Amalfi & Procida",
    country: "Italy",
    region: "Campania",
    coords: "40.63° N, 14.60° E",
    image: italy,
    tagline: "La dolce vita, slowly.",
    description:
      "Lemon groves, cliffside lunches and a Vespa down to the harbour. Sail to the pastel island of Procida and dine where the fishermen do.",
    duration: "8 days",
    nights: 7,
    price: 4120,
    season: "May — Oct",
    accent: "#e9b872",
    highlights: ["Private boat to Capri", "Cooking with a nonna", "Path of the Gods hike"],
    layout: "offset",
  },
];

export const formatPrice = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);
