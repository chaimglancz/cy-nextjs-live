/** @type {import('next').NextConfig} */
const nextConfig = {
  /* config options here */
  reactStrictMode: true,

  // Family pages are turned off for now. The code is still in pages/.
  // To turn them back on: delete this whole rewrites part.
  async rewrites() {
    return {
      beforeFiles: [
        { source: '/family-tree', destination: '/cy-page-off' },
        { source: '/family-tree-editable', destination: '/cy-page-off' },
      ],
    };
  },
};

export default nextConfig;
