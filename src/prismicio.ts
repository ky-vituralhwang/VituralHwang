import {
  createClient as baseCreateClient,
  type ClientConfig,
  type Route,
} from "@prismicio/client";
import { enableAutoPreviews } from "@prismicio/next";
import sm from "../slicemachine.config.json";

/**
 * The project's Prismic repository name.
 */
export const repositoryName =
  process.env.NEXT_PUBLIC_PRISMIC_ENVIRONMENT || sm.repositoryName;

export const repositoryToken =
    process.env.NEXT_PUBLIC_PRISMIC_ACCESS_TOKEN;

/**
 * A list of Route Resolver objects that define how a document's `url` field is resolved.
 *
 * {@link https://prismic.io/docs/route-resolver#route-resolver}
 */
// TODO: Update the routes array to match your project's route structure.
export const routes: Route[] = [
  {
    type: 'home_page',
    path: '/',
  },
  {
    type: 'archive_page',
    path: '/archive',
  },
  {
    type: 'about_page',
    path: '/about',
  },
  {
    type: 'virtuallight_page',
    path: '/vituralight',
  },
  {
    type: 'landing_page',
    path: '/landing/:uid',
  },
  {
    type: 'project',
    path: '/work/:uid',
  },
];

/**
 * Creates a Prismic client for the project's repository. The client is used to
 * query content from the Prismic API.
 *
 * @param config - Configuration for the Prismic client.
 */
export const createClient = (config: ClientConfig = {}) => {
  const client = baseCreateClient(repositoryName, {
    accessToken: repositoryToken,
    routes,
    fetchOptions:
      process.env.NODE_ENV === "production"
        ? { next: { tags: ["prismic"] }, cache: "force-cache" }
        : { next: { revalidate: 30 } },
    ...config,
  });

  enableAutoPreviews({ client });

  return client;
};
