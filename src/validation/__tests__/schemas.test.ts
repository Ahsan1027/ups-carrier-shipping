import { addressSchema, packageSchema, rateRequestSchema } from '../schemas';

describe('Validation Schemas', () => {
  describe('addressSchema', () => {
    it('should validate correct address', () => {
      const address = {
        street: ['123 Main St'],
        city: 'New York',
        state: 'NY',
        postalCode: '10001',
        country: 'US'
      };

      expect(() => addressSchema.parse(address)).not.toThrow();
    });

    it('should reject invalid address', () => {
      const invalidAddress = {
        city: 'New York',
        state: 'NY',
        postalCode: '10001',
        country: 'US'
      };

      expect(() => addressSchema.parse(invalidAddress)).toThrow();
    });
  });

  describe('packageSchema', () => {
    it('should validate correct package', () => {
      const pkg = {
        weight: 5,
        weightUnit: 'LBS',
        dimensions: {
          length: 10,
          width: 8,
          height: 6,
          unit: 'IN'
        }
      };

      expect(() => packageSchema.parse(pkg)).not.toThrow();
    });

    it('should validate package without dimensions', () => {
      const pkg = {
        weight: 5,
        weightUnit: 'LBS'
      };

      expect(() => packageSchema.parse(pkg)).not.toThrow();
    });

    it('should reject package with negative weight', () => {
      const pkg = {
        weight: -5,
        weightUnit: 'LBS'
      };

      expect(() => packageSchema.parse(pkg)).toThrow();
    });
  });

  describe('rateRequestSchema', () => {
    it('should validate correct rate request', () => {
      const request = {
        origin: {
          street: ['123 Main St'],
          city: 'New York',
          state: 'NY',
          postalCode: '10001',
          country: 'US'
        },
        destination: {
          street: ['456 Oak Ave'],
          city: 'Los Angeles',
          state: 'CA',
          postalCode: '90001',
          country: 'US'
        },
        packages: [
          {
            weight: 5,
            weightUnit: 'LBS'
          }
        ]
      };

      expect(() => rateRequestSchema.parse(request)).not.toThrow();
    });

    it('should reject request without packages', () => {
      const request = {
        origin: {
          street: ['123 Main St'],
          city: 'New York',
          state: 'NY',
          postalCode: '10001',
          country: 'US'
        },
        destination: {
          street: ['456 Oak Ave'],
          city: 'Los Angeles',
          state: 'CA',
          postalCode: '90001',
          country: 'US'
        },
        packages: []
      };

      expect(() => rateRequestSchema.parse(request)).toThrow();
    });
  });
});
