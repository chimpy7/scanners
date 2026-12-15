/** @type {import("next").NextConfig} */
const config = {
  serverExternalPackages: ["@electric-sql/pglite", "unpdf", "postgres"],
};

export default config;
