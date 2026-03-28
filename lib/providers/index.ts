/**
 * lib/providers/index.ts
 *
 * Provider factory — reads FLIGHT_PROVIDER env var and returns
 * the appropriate FlightProvider implementation.
 *
 * To add a new provider:
 *   1. Create lib/providers/myprovider/index.ts implementing FlightProvider
 *   2. Add a case here
 *   3. Add config to .env.example
 */

import type { FlightProvider } from "./types";

export function getFlightProvider(): FlightProvider {
  const providerName = process.env.FLIGHT_PROVIDER ?? "mock";

  switch (providerName) {
    case "amadeus": {
      // Dynamically import to avoid loading SDK if not configured
      const { AmadeusProvider } = require("./amadeus") as {
        AmadeusProvider: new (config: {
          clientId: string;
          clientSecret: string;
          environment: "test" | "production";
        }) => FlightProvider;
      };

      if (!process.env.AMADEUS_CLIENT_ID || !process.env.AMADEUS_CLIENT_SECRET) {
        console.warn(
          "[providers] FLIGHT_PROVIDER=amadeus but AMADEUS_CLIENT_ID / AMADEUS_CLIENT_SECRET missing. Falling back to mock."
        );
        const { MockProvider } = require("./mock") as {
          MockProvider: new () => FlightProvider;
        };
        return new MockProvider();
      }

      return new AmadeusProvider({
        clientId: process.env.AMADEUS_CLIENT_ID,
        clientSecret: process.env.AMADEUS_CLIENT_SECRET,
        environment:
          (process.env.AMADEUS_ENVIRONMENT as "test" | "production") ?? "test",
      });
    }

    case "mock":
    default: {
      const { MockProvider } = require("./mock") as {
        MockProvider: new () => FlightProvider;
      };
      return new MockProvider();
    }
  }
}

// Alias — some modules import getProvider, others import getFlightProvider
export const getProvider = getFlightProvider;

// Re-export types so consumers only need one import path
export type {
  FlightProvider,
  SearchParams,
  FlightSearchResult,
  NormalizedFlightOffer,
  NormalizedSegment,
  AirportSuggestion,
} from "./types";
