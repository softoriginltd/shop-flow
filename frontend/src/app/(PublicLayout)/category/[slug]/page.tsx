"use client";
import { useParams } from "next/navigation";
import ProductsPage from "@/app/(PublicLayout)/products/page";
export default function CategoryRoute(){const params=useParams<{slug:string}>();return <ProductsPage categorySlug={params.slug}/>}
