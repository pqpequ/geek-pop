import type { Core } from '@strapi/strapi';

const config = ({ env }: Core.Config.Shared.ConfigParams): Core.Config.Plugin => {
  const gcsBucket = env('GCS_BUCKET');

  if (gcsBucket) {
    return {
      upload: {
        config: {
          provider: '@strapi-community/strapi-provider-upload-google-cloud-storage',
          providerOptions: {
            bucketName: gcsBucket,
            publicFiles: true,
            uniform: true,
            basePath: '',
          },
        },
      },
    };
  }

  return {};
};

export default config;
