import { useParams } from "next/navigation";
import type { Product } from "../types/products";
import Link from "next/link";
import { formatPrice } from "../lib/format-price";
import { useState } from "react";
import { ProductImage } from "./ProductImage";
export function ProductDetailsPage(props: {
  onAddCart: (
    productId: number,
    variantId: number,
    countAddProducts: number,
  ) => void;
  products: Product[];
  isLoading: boolean;
  catalogError: string;
  onRetry: () => void;
}) {
  const { slug } = useParams<{slug:string}>();
  const [addedVariantId, setAddedVariantId] = useState("");
  const [selectedVariantId, setVariantId] = useState("");
  const [countAddProducts, setCountAddProducts] = useState(1);

  const product = props.products.find((product) => product.slug === slug);

  if (props.isLoading)
    return (
      <section className="py-[48px]">
        <p role="status">Loading product…</p>
      </section>
    );
  if (props.catalogError !== "")
    return (
      <section className="py-[48px]">
        <p role="alert">{props.catalogError}</p>
        <button
          type="button"
          className="mt-[12px] min-h-[44px] px-[16px] py-[10px] border-[1px] border-[#e5ddd3] rounded-[8px] bg-[white] text-[#29241f]"
          onClick={props.onRetry}
        >
          Try again
        </button>
      </section>
    );

  if (product === undefined) {
    return (
      <section className="py-[48px]">
        <h1 className="text-[30px] font-[600]">Product not found</h1>
        <Link
          href="/#collection"
          className="mt-[24px] min-h-[44px]  inline-flex items-center text-[#765341] font-[600] hover:underline"
        >
          Back to the collection
        </Link>
      </section>
    );
  }

  const selectedVariant = product.variants.find(
    (productVariant) => productVariant.id === Number(selectedVariantId),
  );
  const sizeOption = product.variants.map((productSize) => (
    <option
      key={productSize.id}
      value={productSize.id}
      disabled={!productSize.isAvailable}
    >
      {productSize.size} {!productSize.isAvailable && "- unavailable"}
    </option>
  ));
  const isAvailable = product.variants.some((variant) => variant.isAvailable);
  return (
    <section className="py-[48px]">
      <ProductImage
        imageUrl={product.imageUrl}
        imageAlt={product.imageAlt}
        key={product.imageUrl}
        className="w-full max-w-[480px] aspect-square object-contain mb-[24px] rounded-[12px] "
      />
      <h1 className="text-[36px] font-[600] leading-[1.2]">{product.name}</h1>
      <p className="text-[12px] mt-[12px] text-[#6b6259] uppercase">
        {product.category}
      </p>
      <p className="mt-[24px] max-w-[680px] leading-[1.7] text-[#6b6259]">
        {product.description}
      </p>
      <p className="mt-[24px] text-[24px] font-[600]">
        {selectedVariant !== undefined
          ? formatPrice(selectedVariant.price)
          : formatPrice(product.price)}
      </p>
      {!isAvailable && (
        <p className="text-[14px] font-[600] text-[#9b2c2c] mt-[8px]">
          This product is currently unavailable.
        </p>
      )}
      {isAvailable && (
        <div className="mt-[24px] flex flex-col gap-[8px]">
          <label htmlFor="size">Size</label>
          <select
            id="size"
            className="w-full max-w-[320px] min-h-[44px] border-[1px] border-[#e5ddd3] rounded-[8px] bg-[white] text-[#29241f] px-[12px] py-[10px]"
            name="size"
            value={selectedVariantId}
            onChange={(event) => {
              setVariantId(event.currentTarget.value);
              setAddedVariantId("");
            }}
          >
            <option value="" disabled>
              Choose a size
            </option>
            {sizeOption}
          </select>
          <p>Quantity</p>
          <div className="flex flex-row items-center gap-[12px]">
            <button
              type="button"
              disabled={countAddProducts <= 1}
              className="w-[44px] h-[44px] border-[1px]  border-[#e5ddd3] rounded-[8px]"
              aria-label={"Decrease quantity"}
              onClick={() => {
                setCountAddProducts((previousCount) =>
                  Math.max(1, previousCount - 1),
                );
                setAddedVariantId("");
              }}
            >
              -
            </button>

            {countAddProducts}
            <button
              type="button"
              aria-label={"Increase quantity"}
              className="w-[44px] h-[44px] border-[1px] border-[#e5ddd3] rounded-[8px]"
              disabled={countAddProducts >= 10}
              onClick={() => {
                setCountAddProducts((previousCount) =>
                  Math.min(10, previousCount + 1),
                );
                setAddedVariantId("");
              }}
            >
              +
            </button>
          </div>

          <button
            type="button"
            className="mt-[8px] self-start min-h-[44px] px-[24px] rounded-[8px] bg-[#765341] text-[white] disabled:opacity-[50%] disabled:cursor-not-allowed "
            disabled={
              selectedVariant === undefined || !selectedVariant.isAvailable
            }
            onClick={() => {
              if (selectedVariant === undefined || !selectedVariant.isAvailable)
                return;
              props.onAddCart(product.id, selectedVariant.id, countAddProducts);
              setAddedVariantId(selectedVariantId);
            }}
          >
            Add to cart
          </button>
          <p role="status">
            {addedVariantId !== "" && addedVariantId === selectedVariantId
              ? `Added to cart: ${countAddProducts}`
              : ""}
          </p>
          {selectedVariant !== undefined && (
            <p>Selected size: {selectedVariant.size}</p>
          )}
        </div>
      )}
      <Link
        href="/#collection"
        className="mt-[24px] min-h-[44px]  inline-flex items-center text-[#765341] font-[600] hover:underline"
      >
        Back to the collection
      </Link>
    </section>
  );
}
