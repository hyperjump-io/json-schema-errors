import * as Instance from "@hyperjump/json-schema/instance/experimental";
import { describeKeyword, getSiblingKeywordLocation } from "../json-schema-errors.js";

/**
 * @import { ErrorHandler, ErrorObject } from "../index.d.ts"
 */

/** @type ErrorHandler */
const minimumErrorHandler = {
  error: (normalizedErrors, instance, context) => {
    let highestMinimum = -Infinity;
    let isExclusive = false;
    /** @type string[] */
    let schemaLocations = [];

    for (const schemaLocation in normalizedErrors["https://json-schema.org/keyword/minimum"]) {
      if (normalizedErrors["https://json-schema.org/keyword/minimum"][schemaLocation].valid !== false) {
        continue;
      }

      const minimum = /** @type number */ (normalizedErrors["https://json-schema.org/keyword/minimum"][schemaLocation].value);

      if (minimum > highestMinimum) {
        highestMinimum = minimum;
        schemaLocations = [schemaLocation];
      }
    }

    for (const schemaLocation in normalizedErrors["https://json-schema.org/keyword/exclusiveMinimum"]) {
      if (normalizedErrors["https://json-schema.org/keyword/exclusiveMinimum"][schemaLocation].valid !== false) {
        continue;
      }

      const exclusiveMinimum = /** @type number */ (normalizedErrors["https://json-schema.org/keyword/exclusiveMinimum"][schemaLocation].value);

      if (exclusiveMinimum > highestMinimum || (exclusiveMinimum === highestMinimum && !isExclusive)) {
        highestMinimum = exclusiveMinimum;
        isExclusive = true;
        schemaLocations = [schemaLocation];
      }
    }

    for (const schemaLocation in normalizedErrors["https://json-schema.org/keyword/draft-04/minimum"]) {
      if (normalizedErrors["https://json-schema.org/keyword/draft-04/minimum"][schemaLocation].valid !== false) {
        continue;
      }

      const [minimum, exclusive] = /** @type [number, boolean] */ (normalizedErrors["https://json-schema.org/keyword/draft-04/minimum"][schemaLocation].value);
      if (minimum > highestMinimum || (minimum === highestMinimum && exclusive && !isExclusive)) {
        highestMinimum = minimum;
        isExclusive = exclusive;
        schemaLocations = [schemaLocation];
        if (exclusive) {
          const exclusiveLocation = getSiblingKeywordLocation(context.ast, schemaLocation, "https://json-schema.org/keyword/draft-04/exclusiveMinimum");
          schemaLocations.push(exclusiveLocation);
        }
      }
    }

    if (highestMinimum === -Infinity) {
      return [];
    } else if (isExclusive) {
      return [{
        message: context.localization.getExclusiveMinimumErrorMessage(highestMinimum),
        instanceLocation: Instance.uri(instance),
        schemaLocations: schemaLocations
      }];
    } else {
      return [{
        message: context.localization.getMinimumErrorMessage(highestMinimum),
        instanceLocation: Instance.uri(instance),
        schemaLocations: schemaLocations
      }];
    }
  },

  success: (normalizedOutput, instance, context) => {
    /** @type ErrorObject[] */
    const successes = [];

    successes.push(...describeKeyword(normalizedOutput, "https://json-schema.org/keyword/minimum", instance, (/** @type number */ minimum) => {
      return context.localization.getMinimumSuccessMessage(minimum);
    }));

    successes.push(...describeKeyword(normalizedOutput, "https://json-schema.org/keyword/exclusiveMinimum", instance, (/** @type number */ exclusiveMinimum) => {
      return context.localization.getExclusiveMinimumSuccessMessage(exclusiveMinimum);
    }));

    // Draft-04 has a boolean 'exclusiveMinimum' keyword that modifies 'minimum'
    for (const schemaLocation in normalizedOutput["https://json-schema.org/keyword/draft-04/minimum"]) {
      const [minimum, exclusive] = /** @type [number, boolean] */ (normalizedOutput["https://json-schema.org/keyword/draft-04/minimum"][schemaLocation].value);
      if (exclusive) {
        const exclusiveLocation = getSiblingKeywordLocation(context.ast, schemaLocation, "https://json-schema.org/keyword/draft-04/exclusiveMinimum");
        successes.push({
          message: context.localization.getExclusiveMinimumSuccessMessage(minimum),
          instanceLocation: Instance.uri(instance),
          schemaLocations: [schemaLocation, exclusiveLocation]
        });
      } else {
        successes.push({
          message: context.localization.getMinimumSuccessMessage(minimum),
          instanceLocation: Instance.uri(instance),
          schemaLocations: [schemaLocation]
        });
      }
    }

    return successes;
  }
};

export default minimumErrorHandler;
