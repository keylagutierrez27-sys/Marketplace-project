export type ListingType = 'producto' | 'servicio' | 'tutoria';

export type ActiveView =
  | 'inicio'
  | 'productos'
  | 'servicios'
  | 'tutorias'
  | 'detalle'
  | 'publicar'
  | 'login'
  | 'registro'
  | 'perfil'
  | 'publicaciones'
  | 'solicitudes'
  | 'acuerdos'
  | 'pagos'
  | 'notificaciones'
  | 'registrar-pago'
  | 'sdd-portal';

export interface User {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  school: string;
  avatar_url: string;
  rating_avg: number;
  rating_count: number;
  completed_agreements: number;
  created_at: string;
}

export interface PaymentConfig {
  user_id: string;
  method: 'Yape' | 'Plin' | 'Transferencia';
  phone: string;
  holder_name: string;
  qr_image_url: string;
  updated_at?: string;
}

export interface Listing {
  id: string;
  seller_id: string;
  type: ListingType;
  title: string;
  category: string;
  condition: string;
  modality: string;
  session_type: string;
  price: string | number | null;
  price_unit: string;
  description: string;
  topics: string[];
  images: string[];
  slots: string[];
  status: 'disponible' | 'reservado' | 'borrador' | 'pausado';
  created_at: string;
  seller_name: string;
  seller_school: string;
  seller_rating: number | null;
  seller_rating_count: number;
}

export interface ReviewItem {
  id: string;
  rating: number;
  comment: string;
  created_at: string;
  reviewer_name: string;
  reviewer_school: string;
  listing_title?: string;
}

export interface RequestItem {
  id: string;
  listing_id: string;
  buyer_id: string;
  seller_id: string;
  selected_date: string;
  selected_slot: string;
  notes: string;
  status: 'pendiente' | 'aceptada' | 'rechazada' | 'cancelada' | 'completada';
  created_at: string;
  listing_title: string;
  listing_type: ListingType;
  listing_price: string | number | null;
  listing_price_unit: string;
  listing_image: string;
  counterpart_name: string;
  counterpart_school: string;
  agreement_id?: string | null;
  agreement_status?: string | null;
}

export interface AgreementItem {
  id: string;
  request_id: string;
  listing_id: string;
  buyer_id: string;
  seller_id: string;
  role: 'buyer' | 'seller';
  amount: number;
  status: 'pendiente_pago' | 'en_revision' | 'confirmado' | 'completado' | 'cancelado';
  payment_method: string;
  operation_number: string;
  payment_date: string;
  voucher_url: string;
  session_link: string;
  scheduled_label: string;
  created_at: string;
  updated_at: string;
  listing_title: string;
  listing_type: ListingType;
  listing_modality: string;
  listing_image: string;
  buyer_name: string;
  buyer_school: string;
  seller_name: string;
  seller_school: string;
  seller_p2p_method?: string;
  seller_p2p_phone?: string;
  seller_p2p_holder?: string;
  seller_p2p_qr?: string;
  review_id?: string | null;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  category: 'solicitud' | 'pago' | 'resena' | 'acuerdo';
  title: string;
  message: string;
  action_label: string;
  target_view: ActiveView;
  related_id: string;
  is_read: number;
  created_at: string;
}

export interface CacheStats {
  size: number;
  maxEntries: number;
  ttlMs: number;
  hits: number;
  misses: number;
  sets: number;
  evictions: number;
  invalidations: number;
  hitRate: number;
}
