import { 
  useGetOrder, getGetOrderQueryKey, 
  useGetProduct, getGetProductQueryKey, 
  useListProducts, getListProductsQueryKey 
} from "@workspace/api-client-react";
import type { ToolCall } from "@workspace/api-client-react/src/generated/api.schemas";
import { Package, Hash, Tag, Layers, DollarSign } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export function ToolPreview({ tool }: { tool: ToolCall }) {
  if (tool.name === 'get_order' && tool.arguments?.id) {
     return <OrderPreview id={String(tool.arguments.id)} />;
  }
  if (tool.name === 'get_product' && tool.arguments?.id) {
     return <ProductPreview id={Number(tool.arguments.id)} />;
  }
  if (tool.name === 'search_products') {
     return <SearchPreview q={tool.arguments?.q ? String(tool.arguments.q) : undefined} />;
  }
  
  return (
    <div className="p-3 text-xs text-muted-foreground font-mono bg-background rounded border border-border/50 max-h-[200px] overflow-y-auto">
      {JSON.stringify(tool.result, null, 2)}
    </div>
  );
}

function OrderPreview({ id }: { id: string }) {
  const { data: order, isLoading } = useGetOrder(id, { 
    query: { enabled: !!id, queryKey: getGetOrderQueryKey(id) } 
  });

  if (isLoading) return <Skeleton className="h-16 w-full rounded" />;
  if (!order) return <div className="p-3 text-xs text-muted-foreground">Order not found</div>;

  return (
    <div className="p-3 bg-background rounded border border-border/50 h-full flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="font-semibold text-sm flex items-center gap-1.5"><Hash className="h-3 w-3" /> {order.id}</span>
        <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${order.status === 'delivered' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
          {order.status}
        </span>
      </div>
      <div className="text-xs text-muted-foreground">Customer: {order.customerName}</div>
      <div className="mt-auto pt-2 border-t border-border/50 flex justify-between items-center text-xs font-medium">
        <span>{order.items?.length || 0} items</span>
        <span className="text-foreground">${order.total?.toFixed(2)}</span>
      </div>
    </div>
  );
}

function ProductPreview({ id }: { id: number }) {
  const { data: product, isLoading } = useGetProduct(id, { 
    query: { enabled: !!id, queryKey: getGetProductQueryKey(id) } 
  });

  if (isLoading) return <Skeleton className="h-16 w-full rounded" />;
  if (!product) return <div className="p-3 text-xs text-muted-foreground">Product not found</div>;

  return (
    <div className="p-2 bg-background rounded border border-border/50 h-full flex items-center gap-3">
      <div className="h-12 w-12 rounded bg-muted flex items-center justify-center shrink-0 border border-border/50 overflow-hidden">
        {product.imageUrl ? (
          <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" />
        ) : (
          <Package className="h-5 w-5 text-muted-foreground" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-semibold text-sm truncate">{product.name}</div>
        <div className="flex items-center gap-2 text-[10px] text-muted-foreground mt-0.5 font-medium uppercase tracking-wider">
          <span className="flex items-center gap-1"><Tag className="h-3 w-3" /> {product.brand}</span>
          <span className="flex items-center gap-1"><Layers className="h-3 w-3" /> {product.category}</span>
        </div>
      </div>
      <div className="font-bold text-sm shrink-0 flex items-center">
        <DollarSign className="h-3.5 w-3.5 -mr-0.5 text-muted-foreground" />
        {product.price}
      </div>
    </div>
  );
}

function SearchPreview({ q }: { q?: string }) {
  const { data: products, isLoading } = useListProducts(q ? { q } : undefined, { 
    query: { queryKey: getListProductsQueryKey(q ? { q } : undefined) } 
  });

  if (isLoading) return <Skeleton className="h-16 w-full rounded" />;
  if (!products || products.length === 0) return <div className="p-3 text-xs text-muted-foreground">No products found</div>;

  return (
    <div className="p-2 bg-background rounded border border-border/50 h-full flex flex-col gap-2 max-h-[200px] overflow-y-auto">
      <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest px-1">
        Found {products.length} items
      </div>
      <div className="space-y-1">
        {products.slice(0, 3).map(p => (
          <div key={p.id} className="flex items-center justify-between text-xs p-1.5 hover:bg-muted rounded transition-colors">
            <span className="truncate pr-2 font-medium">{p.name}</span>
            <span className="shrink-0 text-muted-foreground">${p.price}</span>
          </div>
        ))}
        {products.length > 3 && (
          <div className="text-center text-[10px] text-muted-foreground pt-1">+{products.length - 3} more</div>
        )}
      </div>
    </div>
  );
}
