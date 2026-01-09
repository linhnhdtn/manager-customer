import type { LoaderFunctionArgs, ActionFunctionArgs, HeadersFunction } from "react-router";
import { useActionData, Form } from "react-router";
import { authenticate } from "../shopify.server";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { useState } from "react";

// Shopify Metafield Types
const METAFIELD_TYPES = [
  { value: "single_line_text_field", label: "Single line text" },
  { value: "multi_line_text_field", label: "Multi-line text" },
  { value: "number_integer", label: "Integer" },
  { value: "number_decimal", label: "Decimal" },
  { value: "date", label: "Date" },
  { value: "date_time", label: "Date and time" },
  { value: "url", label: "URL" },
  { value: "json", label: "JSON" },
  { value: "boolean", label: "True/False" },
  { value: "color", label: "Color" },
  { value: "weight", label: "Weight" },
  { value: "volume", label: "Volume" },
  { value: "dimension", label: "Dimension" },
  { value: "rating", label: "Rating" },
  { value: "money", label: "Money" },
  { value: "file_reference", label: "File" },
  { value: "page_reference", label: "Page reference" },
  { value: "product_reference", label: "Product reference" },
  { value: "variant_reference", label: "Variant reference" },
  { value: "collection_reference", label: "Collection reference" },
];

// Owner Types
const OWNER_TYPES = [
  { value: "PRODUCT", label: "Product" },
  { value: "PRODUCTVARIANT", label: "Product Variant" },
  { value: "CUSTOMER", label: "Customer" },
  { value: "ORDER", label: "Order" },
  { value: "COLLECTION", label: "Collection" },
  { value: "SHOP", label: "Shop" },
  { value: "PAGE", label: "Page" },
  { value: "BLOG", label: "Blog" },
  { value: "ARTICLE", label: "Article" },
];

interface MetafieldDefinitionCreateData {
  data?: {
    metafieldDefinitionCreate?: {
      createdDefinition?: {
        id: string;
        namespace: string;
        key: string;
        name: string;
      };
      userErrors?: Array<{
        field?: string[];
        message: string;
      }>;
    };
  };
  errors?: Array<{
    message: string;
  }>;
}

export const loader = async ({ request }: LoaderFunctionArgs) => {
  await authenticate.admin(request);
  return null;
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin } = await authenticate.admin(request);
  const formData = await request.formData();

  const name = formData.get("name") as string;
  const namespace = formData.get("namespace") as string;
  const key = formData.get("key") as string;
  const type = formData.get("type") as string;
  const ownerType = formData.get("ownerType") as string;
  const description = formData.get("description") as string;

  // Validation
  if (!name || !namespace || !key || !type || !ownerType) {
    return {
      success: false,
      error: "Please fill in all required fields",
    };
  }

  try {
    const response = await admin.graphql<MetafieldDefinitionCreateData>(
      `#graphql
      mutation CreateMetafieldDefinition($definition: MetafieldDefinitionInput!) {
        metafieldDefinitionCreate(definition: $definition) {
          createdDefinition {
            id
            namespace
            key
            name
          }
          userErrors {
            field
            message
          }
        }
      }`,
      {
        variables: {
          definition: {
            name: name,
            namespace: namespace,
            key: key,
            description: description || `Metafield for ${name}`,
            type: type,
            ownerType: ownerType,
            access: {
              storefront: "PUBLIC_READ",
            },
          },
        },
      }
    );

    const responseJson = await response.json();

    // Check for GraphQL errors
    if (responseJson.errors) {
      return {
        success: false,
        error: responseJson.errors[0]?.message || "Unknown error occurred",
      };
    }

    if (
      responseJson.data?.metafieldDefinitionCreate?.userErrors &&
      responseJson.data.metafieldDefinitionCreate.userErrors.length > 0
    ) {
      return {
        success: false,
        error:
          responseJson.data.metafieldDefinitionCreate.userErrors[0]?.message ||
          "Unknown error",
      };
    }

    return {
      success: true,
      metafieldDefinition: responseJson.data?.metafieldDefinitionCreate?.createdDefinition,
      message: `Successfully created metafield definition: ${namespace}.${key}`,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error occurred",
    };
  }
};

export default function AppMetafields() {
  const actionData = useActionData<typeof action>();
  const [formKey, setFormKey] = useState(0);

  // Reset form after successful submission
  if (actionData?.success && formKey === 0) {
    setTimeout(() => setFormKey((prev) => prev + 1), 100);
  }

  return (
    <s-page heading="Create Metafield Definition">
      <s-section>
        <s-paragraph>
          Create a new metafield definition to store custom data on your Shopify resources.
        </s-paragraph>

        {actionData?.success && (
          <s-box padding="base" background="success" borderRadius="base">
            <s-paragraph>{actionData.message}</s-paragraph>
          </s-box>
        )}

        {actionData?.error && (
          <s-box padding="base" background="critical" borderRadius="base">
            <s-paragraph>Error: {actionData.error}</s-paragraph>
          </s-box>
        )}

        <s-box padding="base" borderWidth="base" borderRadius="base">
          <Form method="post" key={formKey}>
            <s-stack direction="vertical" gap="base">
              {/* Owner Type */}
              <s-stack direction="vertical" gap="xs">
                <s-label htmlFor="ownerType">
                  Owner Type <span style={{ color: "red" }}>*</span>
                </s-label>
                <select
                  id="ownerType"
                  name="ownerType"
                  required
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: "4px",
                    border: "1px solid #c9cccf",
                    fontSize: "14px",
                  }}
                >
                  <option value="">Select owner type...</option>
                  {OWNER_TYPES.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </s-stack>

              {/* Name */}
              <s-stack direction="vertical" gap="xs">
                <s-label htmlFor="name">
                  Name <span style={{ color: "red" }}>*</span>
                </s-label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  placeholder="e.g., Amazon URL"
                  required
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: "4px",
                    border: "1px solid #c9cccf",
                    fontSize: "14px",
                  }}
                />
                <s-text size="sm" color="subdued">
                  The display name for this metafield
                </s-text>
              </s-stack>

              {/* Namespace */}
              <s-stack direction="vertical" gap="xs">
                <s-label htmlFor="namespace">
                  Namespace <span style={{ color: "red" }}>*</span>
                </s-label>
                <input
                  id="namespace"
                  name="namespace"
                  type="text"
                  placeholder="e.g., custom"
                  required
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: "4px",
                    border: "1px solid #c9cccf",
                    fontSize: "14px",
                  }}
                />
                <s-text size="sm" color="subdued">
                  A container for a group of metafields (lowercase, no spaces)
                </s-text>
              </s-stack>

              {/* Key */}
              <s-stack direction="vertical" gap="xs">
                <s-label htmlFor="key">
                  Key <span style={{ color: "red" }}>*</span>
                </s-label>
                <input
                  id="key"
                  name="key"
                  type="text"
                  placeholder="e.g., amazon_url"
                  required
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: "4px",
                    border: "1px solid #c9cccf",
                    fontSize: "14px",
                  }}
                />
                <s-text size="sm" color="subdued">
                  Unique identifier for this metafield (lowercase, underscore-separated)
                </s-text>
              </s-stack>

              {/* Type */}
              <s-stack direction="vertical" gap="xs">
                <s-label htmlFor="type">
                  Type <span style={{ color: "red" }}>*</span>
                </s-label>
                <select
                  id="type"
                  name="type"
                  required
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: "4px",
                    border: "1px solid #c9cccf",
                    fontSize: "14px",
                  }}
                >
                  <option value="">Select type...</option>
                  {METAFIELD_TYPES.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
                <s-text size="sm" color="subdued">
                  The data type for this metafield
                </s-text>
              </s-stack>

              {/* Description */}
              <s-stack direction="vertical" gap="xs">
                <s-label htmlFor="description">Description (Optional)</s-label>
                <textarea
                  id="description"
                  name="description"
                  placeholder="e.g., Amazon product URL for buy button"
                  rows={3}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: "4px",
                    border: "1px solid #c9cccf",
                    fontSize: "14px",
                    fontFamily: "inherit",
                  }}
                />
                <s-text size="sm" color="subdued">
                  Help text to describe this metafield
                </s-text>
              </s-stack>

              {/* Submit Button */}
              <s-stack direction="horizontal" gap="base">
                <button
                  type="submit"
                  style={{
                    padding: "10px 20px",
                    backgroundColor: "#008060",
                    color: "white",
                    border: "none",
                    borderRadius: "4px",
                    fontSize: "14px",
                    fontWeight: "600",
                    cursor: "pointer",
                  }}
                >
                  Create Metafield Definition
                </button>
              </s-stack>
            </s-stack>
          </Form>
        </s-box>

        {/* Info Box */}
        <s-box padding="base" background="info" borderRadius="base">
          <s-stack direction="vertical" gap="xs">
            <s-text weight="semibold">✓ Storefront API Access:</s-text>
            <s-text size="sm">
              Metafields created through this form automatically have Storefront API access enabled (PUBLIC_READ),
              making them accessible in Liquid templates and theme extensions.
            </s-text>
            <s-text weight="semibold" style={{ marginTop: "12px" }}>Examples:</s-text>
            <s-text size="sm">
              • <strong>Product Amazon URL:</strong> namespace: "custom", key: "amazon_url", type: "url"
            </s-text>
            <s-text size="sm">
              • <strong>Customer Cart Limit:</strong> namespace: "cart_limits", key: "max_amount", type: "number_integer"
            </s-text>
            <s-text size="sm">
              • <strong>Product Instructions:</strong> namespace: "custom", key: "instructions", type: "multi_line_text_field"
            </s-text>
          </s-stack>
        </s-box>
      </s-section>
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
