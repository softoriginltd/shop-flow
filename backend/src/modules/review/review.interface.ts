export type ReviewProductSummary = {
    id: string;
    name: string;
    slug: string;
    sku: string;
};

export type ReviewImageItem = {
    id: string;
    reviewId: string;
    url: string;
    publicId: string | null;
    altText: string | null;
    sortOrder: number;
    createdAt: Date;
};

export type ReviewItem = {
    id: string;
    productId: string;
    customerName: string;
    email: string | null;
    rating: number;
    comment: string | null;
    status: boolean;
    createdAt: Date;
    updatedAt: Date;
    images: ReviewImageItem[];
    likeCount: number;
    likedByMe: boolean;
    product: ReviewProductSummary;
};

export type ReviewStats = {
    productId: string;
    productSlug?: string;
    averageRating: number;
    totalReviews: number;
    ratingDistribution: {
        rating: number;
        count: number;
    }[];
};

export type ReviewListFilters = {
    search?: string;
    productId?: string;
    productSlug?: string;
    status?: boolean;
    rating?: number;
    page?: number;
    limit?: number;
};

export type ReviewImagePayload = {
    url: string;
    publicId?: string | null;
    altText?: string | null;
    sortOrder?: number;
};

export type CreateReviewPayload = {
    productId: string;
    customerName: string;
    email?: string;
    rating: number;
    comment?: string;
    status?: boolean;
    images?: ReviewImagePayload[];
};

export type UpdateReviewPayload = Partial<CreateReviewPayload> & {
    keepImageIds?: string[];
};

export type UpdateReviewStatusPayload = {
    status: boolean;
};
