import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  EmailAuthProvider,
  User,
  browserLocalPersistence,
  browserSessionPersistence,
  confirmPasswordReset,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  OperationType,
  auth,
  createEmployeeAuthAccount,
  db,
  googleProvider,
  handleFirestoreError,
  storage,
  testConnection,
} from '../lib/firebase';
import {
  DEFAULT_COUPONS,
  DEFAULT_STORE_SETTINGS,
} from '../lib/seedData';
import {
  CATALOG_SCHEMA_VERSION,
  OFFICIAL_CATEGORIES,
  OFFICIAL_PRODUCTS,
} from '../lib/catalogSeed';
import { safeId, stripUndefined } from '../lib/validation';
import {
  ActivityLog,
  AdminSection,
  AppRoute,
  CartItem,
  Category,
  ContactMessage,
  Coupon,
  InventoryLog,
  MessageStatus,
  NotificationItem,
  Order,
  OrderStatus,
  OrderStatusEvent,
  PaymentMethod,
  PaymentStatus,
  Product,
  ProductVariation,
  Review,
  StaffMember,
  StaffRole,
  StoreSettings,
  UserProfile,
  UserRole,
  WishlistItem,
} from '../types';
import { ToastContainer, ToastMessage } from '../components/ui/Toast';

const GUEST_CART_KEY = 'sommarket_guest_cart_v2';
const GUEST_WISHLIST_KEY = 'sommarket_guest_wishlist_v2';
const RECENTLY_VIEWED_KEY = 'sommarket_recently_viewed_v1';

interface CheckoutPayload {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  shippingCity: string;
  shippingCountry: string;
  shippingPostalCode: string;
  paymentMethod: PaymentMethod;
  paymentReference?: string;
  couponCode?: string;
}

interface StoreContextValue {
  route: AppRoute;
  navigate: (next: AppRoute) => void;
  goBack: () => void;
  notify: (message: string, type?: 'success' | 'error' | 'info') => void;

  // Auth & RBAC
  authReady: boolean;
  firebaseUser: User | null;
  profile: UserProfile | null;
  userRole: UserRole;
  isAdmin: boolean;
  isStaff: boolean;
  defaultDashboardSectionForRole: (role: UserRole) => AdminSection;
  loginWithEmail: (email: string, password: string, remember: boolean) => Promise<UserRole>;
  registerWithEmail: (fullName: string, email: string, password: string, phone?: string) => Promise<void>;
  loginWithGoogle: (remember: boolean) => Promise<UserRole>;
  redirectAfterAuth: (role: UserRole) => void;
  logout: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  completePasswordReset: (oobCode: string, newPassword: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  changeAccountPassword: (currentPassword: string, newPassword: string) => Promise<void>;
  updateUserProfile: (data: Partial<UserProfile>) => Promise<void>;

  // Catalog
  categories: Category[];
  products: Product[];
  coupons: Coupon[];
  storeSettings: StoreSettings;
  catalogIsSeeded: boolean;
  catalogVersion: string;
  catalogResetState: {
    running: boolean;
    step: string;
    progress: number;
    lastSummary: string;
    error: string;
  };
  loadingCatalog: boolean;
  refreshCatalog: () => Promise<void>;
  resetAndReplaceCatalog: () => Promise<void>;

  // Compare & Recently Viewed
  compareIds: string[];
  toggleCompare: (productId: string) => void;
  clearCompare: () => void;
  recentlyViewedIds: string[];
  trackProductView: (productId: string) => void;

  // Cart & Wishlist
  cart: CartItem[];
  wishlist: WishlistItem[];
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  lastAddedItem: CartItem | null;
  cartCount: number;
  cartSubtotal: number;
  addToCart: (
    product: Product,
    quantity?: number,
    variant?: string,
    variation?: ProductVariation
  ) => Promise<void>;
  updateCartQuantity: (itemId: string, quantity: number) => Promise<void>;
  removeFromCart: (itemId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  toggleWishlist: (product: Product) => Promise<void>;
  isInWishlist: (productId: string) => boolean;

  // Orders & Reviews
  userOrders: Order[];
  allOrders: Order[];
  allCustomers: UserProfile[];
  staffMembers: StaffMember[];
  contactMessages: ContactMessage[];
  inventoryLogs: InventoryLog[];
  activityLogs: ActivityLog[];
  notifications: NotificationItem[];
  unreadNotificationsCount: number;
  loadingOrders: boolean;
  loadingAdminData: boolean;
  refreshUserOrders: () => Promise<void>;
  refreshAdminData: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  placeOrder: (payload: CheckoutPayload) => Promise<Order>;
  cancelOwnOrder: (orderId: string) => Promise<void>;
  trackOrderByNumber: (orderNumber: string) => Promise<Order | null>;
  fetchProductReviews: (productId: string) => Promise<Review[]>;
  submitProductReview: (productId: string, rating: number, comment: string) => Promise<void>;

  // Contact Support
  submitContactMessage: (input: {
    fullName: string;
    email: string;
    phone: string;
    subject: string;
    message: string;
    orderNumber?: string;
  }) => Promise<void>;
  replyContactMessage: (
    messageId: string,
    reply: string,
    status: MessageStatus
  ) => Promise<void>;

  // Coupons
  validateCoupon: (code: string, subtotal: number) => { coupon: Coupon | null; discount: number; error?: string };
  saveCoupon: (coupon: Omit<Coupon, 'createdAt' | 'updatedAt'>, isNew: boolean) => Promise<void>;
  deleteCoupon: (couponId: string) => Promise<void>;

  // Admin & Staff Mutations
  saveCategory: (cat: Omit<Category, 'createdAt' | 'updatedAt'>, isNew: boolean) => Promise<void>;
  toggleCategoryActive: (categoryId: string, isActive: boolean) => Promise<void>;
  deleteCategory: (categoryId: string) => Promise<void>;
  saveProduct: (prod: Omit<Product, 'createdAt' | 'updatedAt'>, isNew: boolean) => Promise<void>;
  toggleProductActive: (productId: string, isActive: boolean) => Promise<void>;
  deleteProduct: (productId: string) => Promise<void>;
  adjustProductStock: (productId: string, newStock: number, reason?: string) => Promise<void>;
  uploadProductImage: (file: File) => Promise<string>;
  updateOrderAdmin: (
    orderId: string,
    updates: {
      status?: OrderStatus;
      paymentStatus?: PaymentStatus;
      trackingNote?: string;
      estimatedDelivery?: string;
      assignedProcessorId?: string;
      assignedProcessorName?: string;
      assignedDeliveryId?: string;
      assignedDeliveryName?: string;
    }
  ) => Promise<void>;
  registerStaffEmployee: (input: {
    fullName: string;
    email: string;
    phone: string;
    role: StaffRole;
    departmentNote: string;
    tempPassword: string;
  }) => Promise<void>;
  assignExistingUserAsStaff: (
    user: UserProfile,
    role: StaffRole,
    departmentNote: string
  ) => Promise<void>;
  updateStaffMember: (
    uid: string,
    updates: Partial<Pick<StaffMember, 'fullName' | 'phone' | 'role' | 'active' | 'departmentNote'>>
  ) => Promise<void>;
  sendStaffPasswordReset: (email: string) => Promise<void>;
  updateCustomerRole: (uid: string, makeAdmin: boolean) => Promise<void>;
  saveStoreSettings: (settings: Omit<StoreSettings, 'updatedAt'>) => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function readLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function defaultDashboardSectionForRole(role: UserRole): AdminSection {
  switch (role) {
    case 'order_processing':
      return 'orders';
    case 'delivery':
      return 'deliveries';
    case 'support':
      return 'messages';
    case 'inventory':
      return 'inventory';
    default:
      return 'overview';
  }
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<AppRoute>(() => {
    const params = new URLSearchParams(window.location.search);
    const oobCode = params.get('oobCode');
    const mode = params.get('mode');
    if (mode === 'resetPassword' && oobCode) {
      return { page: 'reset-password', oobCode };
    }
    return { page: 'home' };
  });

  const historyRef = useRef<AppRoute[]>([]);
  const lastShoppingRouteRef = useRef<AppRoute | null>(null);
  const isPlacingOrderRef = useRef(false);
  const pendingRegistrationRef = useRef<{ fullName: string; phone: string } | null>(null);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const notify = useCallback((message: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = safeId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const navigate = useCallback((next: AppRoute) => {
    setRoute((current) => {
      // Remember the last shopping page before navigating to login/register
      if (
        ['login', 'register', 'forgot-password', 'reset-password'].includes(next.page) &&
        ['shop', 'product', 'cart', 'checkout', 'wishlist', 'compare', 'contact'].includes(
          current.page
        )
      ) {
        lastShoppingRouteRef.current = current;
      }
      historyRef.current.push(current);
      return next;
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const goBack = useCallback(() => {
    const prev = historyRef.current.pop();
    if (prev) {
      setRoute(prev);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setRoute({ page: 'shop' });
    }
  }, []);

  // Auth & RBAC
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [userRole, setUserRole] = useState<UserRole>('customer');

  const isAdmin = userRole === 'admin';
  const isStaff = ['admin', 'order_processing', 'delivery', 'support', 'inventory'].includes(
    userRole
  );

  // Catalog (strictly backed by Firestore — no hardcoded fallback arrays)
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>(DEFAULT_COUPONS);
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [catalogIsSeeded, setCatalogIsSeeded] = useState(false);
  const [catalogVersion, setCatalogVersion] = useState('');
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [catalogResetState, setCatalogResetState] = useState({
    running: false,
    step: '',
    progress: 0,
    lastSummary: '',
    error: '',
  });
  const autoUpgradeTriggeredRef = useRef<string | null>(null);

  // Compare & Recently Viewed
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>(() =>
    readLocalJson<string[]>(RECENTLY_VIEWED_KEY, [])
  );

  // Cart & Wishlist
  const [cart, setCart] = useState<CartItem[]>(() => readLocalJson<CartItem[]>(GUEST_CART_KEY, []));
  const [wishlist, setWishlist] = useState<WishlistItem[]>(() =>
    readLocalJson<WishlistItem[]>(GUEST_WISHLIST_KEY, [])
  );
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [lastAddedItem, setLastAddedItem] = useState<CartItem | null>(null);

  // Data collections
  const [userOrders, setUserOrders] = useState<Order[]>([]);
  const [allOrders, setAllOrders] = useState<Order[]>([]);
  const [allCustomers, setAllCustomers] = useState<UserProfile[]>([]);
  const [staffMembers, setStaffMembers] = useState<StaffMember[]>([]);
  const [contactMessages, setContactMessages] = useState<ContactMessage[]>([]);
  const [inventoryLogs, setInventoryLogs] = useState<InventoryLog[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [loadingAdminData, setLoadingAdminData] = useState(false);

  const unreadNotificationsCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  useEffect(() => {
    testConnection();
  }, []);

  const sortByCreatedDesc = <T extends { createdAt?: unknown }>(list: T[]): T[] =>
    [...list].sort((a, b) => {
      const ta = (a.createdAt as { toMillis?: () => number })?.toMillis?.() || new Date(String(a.createdAt || 0)).getTime() || 0;
      const tb = (b.createdAt as { toMillis?: () => number })?.toMillis?.() || new Date(String(b.createdAt || 0)).getTime() || 0;
      return tb - ta;
    });

  // Load live catalog strictly from Firestore (fault-tolerant so a single sub-read never blanks the storefront)
  const refreshCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    try {
      const [catRes, prodRes, settingsRes, stateRes, couponRes] = await Promise.allSettled([
        getDocs(query(collection(db, 'categories'), limit(100))),
        getDocs(query(collection(db, 'products'), limit(300))),
        getDoc(doc(db, 'storeSettings', 'main')),
        getDoc(doc(db, 'storeSettings', 'catalog_state')),
        getDocs(query(collection(db, 'coupons'), limit(50))),
      ]);

      const fetchedCats =
        catRes.status === 'fulfilled'
          ? catRes.value.docs
              .map((d) => d.data() as Category)
              .sort((a, b) => (Number(a.displayOrder) || 999) - (Number(b.displayOrder) || 999))
          : [];
      const fetchedProds =
        prodRes.status === 'fulfilled'
          ? prodRes.value.docs.map((d) => d.data() as Product)
          : [];

      if (catRes.status === 'rejected') {
        console.warn('Categories read error:', catRes.reason);
      }
      if (prodRes.status === 'rejected') {
        console.warn('Products read error:', prodRes.reason);
      }

      setCategories(fetchedCats);
      setProducts(fetchedProds);
      setCatalogIsSeeded(fetchedCats.length > 0 || fetchedProds.length > 0);
      setCatalogVersion(
        stateRes.status === 'fulfilled' && stateRes.value.exists()
          ? String(stateRes.value.data()?.version || '')
          : ''
      );

      if (settingsRes.status === 'fulfilled' && settingsRes.value.exists()) {
        setStoreSettings({
          ...DEFAULT_STORE_SETTINGS,
          ...(settingsRes.value.data() as Partial<StoreSettings>),
        });
      } else {
        setStoreSettings(DEFAULT_STORE_SETTINGS);
      }

      setCoupons(
        couponRes.status === 'fulfilled' && !couponRes.value.empty
          ? couponRes.value.docs.map((d) => d.data() as Coupon)
          : DEFAULT_COUPONS
      );
    } catch (error) {
      console.warn('Catalog read error:', error);
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    refreshCatalog();
  }, [refreshCatalog]);

  // Persist guest cart, wishlist, recently viewed
  useEffect(() => {
    if (!firebaseUser) {
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(cart));
    }
  }, [cart, firebaseUser]);

  useEffect(() => {
    if (!firebaseUser) {
      localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(wishlist));
    }
  }, [wishlist, firebaseUser]);

  useEffect(() => {
    localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(recentlyViewedIds.slice(0, 12)));
  }, [recentlyViewedIds]);

  const trackProductView = useCallback((productId: string) => {
    setRecentlyViewedIds((prev) => [productId, ...prev.filter((id) => id !== productId)].slice(0, 8));
  }, []);

  const toggleCompare = useCallback(
    (productId: string) => {
      setCompareIds((prev) => {
        if (prev.includes(productId)) {
          return prev.filter((id) => id !== productId);
        }
        if (prev.length >= 4) {
          notify('Compare up to 4 products at a time.', 'info');
          return prev;
        }
        notify('Added product to comparison list.', 'success');
        return [...prev, productId];
      });
    },
    [notify]
  );

  const clearCompare = useCallback(() => setCompareIds([]), []);

  // Helpers: create notification & log activity
  const createNotification = useCallback(
    async (input: {
      recipientId: string;
      recipientRole: string;
      type: string;
      title: string;
      message: string;
      linkPage: string;
      linkRef?: string;
    }) => {
      if (!auth.currentUser) return;
      const id = safeId('ntf');
      try {
        await setDoc(doc(db, 'notifications', id), {
          id,
          recipientId: input.recipientId,
          recipientRole: input.recipientRole,
          type: input.type,
          title: input.title.slice(0, 120),
          message: input.message.slice(0, 320),
          read: false,
          linkPage: input.linkPage,
          linkRef: input.linkRef || '',
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        console.warn('Notification write skipped:', err);
      }
    },
    []
  );

  const logActivity = useCallback(
    async (action: string, targetType: string, targetId: string, details: string) => {
      if (!auth.currentUser || !isStaff) return;
      const id = safeId('act');
      try {
        const entry = {
          id,
          actorId: auth.currentUser.uid,
          actorName: (profile?.fullName || auth.currentUser.displayName || auth.currentUser.email || 'Staff').slice(0, 100),
          actorRole: userRole,
          action: action.slice(0, 120),
          targetType: targetType.slice(0, 40),
          targetId: targetId.slice(0, 128),
          details: details.slice(0, 320),
          createdAt: serverTimestamp(),
        };
        await setDoc(doc(db, 'activityLogs', id), entry);
        setActivityLogs((prev) => [{ ...entry, createdAt: new Date() }, ...prev].slice(0, 100));
      } catch (err) {
        console.warn('Activity log skipped:', err);
      }
    },
    [isStaff, profile?.fullName, userRole]
  );

  // Resolve authoritative user role from admins/staff collections
  const resolveRole = useCallback(async (user: User): Promise<UserRole> => {
    const isBootstrap =
      Boolean(user.email) &&
      user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase() &&
      user.emailVerified;
    if (isBootstrap) return 'admin';

    try {
      const adminSnap = await getDoc(doc(db, 'admins', user.uid));
      if (adminSnap.exists()) return 'admin';
    } catch {
      // ignore
    }

    try {
      const staffSnap = await getDoc(doc(db, 'staff', user.uid));
      if (staffSnap.exists()) {
        const st = staffSnap.data() as StaffMember;
        if (st.active) return st.role;
      }
    } catch {
      // ignore
    }

    return 'customer';
  }, []);

  const ensureUserProfile = useCallback(
    async (user: User): Promise<{ prof: UserProfile; resolvedRole: UserRole }> => {
      const resolvedRole = await resolveRole(user);
      const userRef = doc(db, 'users', user.uid);
      const snap = await getDoc(userRef);
      let prof: UserProfile;
      if (snap.exists()) {
        prof = { ...(snap.data() as UserProfile), role: resolvedRole };
      } else {
        const pending = pendingRegistrationRef.current;
        const newProfile: UserProfile = {
          uid: user.uid,
          email: user.email || '',
          fullName: (pending?.fullName || user.displayName || user.email?.split('@')[0] || 'Customer').slice(0, 100),
          phone: (pending?.phone || '').slice(0, 32),
          photoURL: user.photoURL || '',
          address: '',
          city: '',
          country: 'Somalia',
          postalCode: '',
          role: 'customer',
          newsletterOptIn: true,
          notificationsOptIn: true,
        };
        await setDoc(userRef, {
          ...newProfile,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        prof = { ...newProfile, role: resolvedRole };
      }
      return { prof, resolvedRole };
    },
    [resolveRole]
  );

  const loadUserSubcollections = useCallback(async (uid: string) => {
    try {
      const [cartSnap, wishSnap] = await Promise.all([
        getDocs(query(collection(db, 'users', uid, 'cart'), limit(50))),
        getDocs(query(collection(db, 'users', uid, 'wishlist'), limit(100))),
      ]);

      const remoteCart = cartSnap.docs.map((d) => d.data() as CartItem);
      const guestCart = readLocalJson<CartItem[]>(GUEST_CART_KEY, []);

      // Merge guest cart into Firestore cart on login without losing items
      if (guestCart.length > 0) {
        const mergedMap = new Map<string, CartItem>();
        for (const r of remoteCart) mergedMap.set(r.id, r);
        const batch = writeBatch(db);
        for (const g of guestCart.slice(0, 30)) {
          const existing = mergedMap.get(g.id);
          const mergedItem: CartItem = {
            ...g,
            compareAtPrice: g.compareAtPrice || 0,
            variationId: g.variationId || '',
            quantity: Math.min(99, (existing?.quantity || 0) + g.quantity),
          };
          mergedMap.set(g.id, mergedItem);
          batch.set(doc(db, 'users', uid, 'cart', mergedItem.id), {
            ...stripUndefined(mergedItem),
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
        localStorage.removeItem(GUEST_CART_KEY);
        setCart(Array.from(mergedMap.values()));
      } else {
        setCart(remoteCart);
      }

      const remoteWish = wishSnap.docs.map((d) => d.data() as WishlistItem);
      const guestWish = readLocalJson<WishlistItem[]>(GUEST_WISHLIST_KEY, []);
      if (guestWish.length > 0) {
        const wishMap = new Map<string, WishlistItem>();
        for (const w of remoteWish) wishMap.set(w.productId, w);
        const batch = writeBatch(db);
        for (const w of guestWish.slice(0, 30)) {
          if (!wishMap.has(w.productId)) {
            wishMap.set(w.productId, w);
            batch.set(doc(db, 'users', uid, 'wishlist', w.productId), {
              ...w,
              addedAt: serverTimestamp(),
            });
          }
        }
        await batch.commit();
        localStorage.removeItem(GUEST_WISHLIST_KEY);
        setWishlist(Array.from(wishMap.values()));
      } else {
        setWishlist(remoteWish);
      }
    } catch (error) {
      console.warn('Subcollection sync warning:', error);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const { prof, resolvedRole } = await ensureUserProfile(user);
          setProfile(prof);
          setUserRole(resolvedRole);
          await loadUserSubcollections(user.uid);
        } catch (err) {
          console.error('Auth profile init error:', err);
          setProfile(null);
          setUserRole('customer');
        }
      } else {
        setProfile(null);
        setUserRole('customer');
        setUserOrders([]);
        setAllOrders([]);
        setAllCustomers([]);
        setStaffMembers([]);
        setContactMessages([]);
        setInventoryLogs([]);
        setActivityLogs([]);
        setNotifications([]);
        setCart(readLocalJson<CartItem[]>(GUEST_CART_KEY, []));
        setWishlist(readLocalJson<WishlistItem[]>(GUEST_WISHLIST_KEY, []));
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, [ensureUserProfile, loadUserSubcollections]);

  // Notifications loader
  const refreshNotifications = useCallback(async () => {
    if (!auth.currentUser) return;
    try {
      const queries = [
        getDocs(
          query(
            collection(db, 'notifications'),
            where('recipientId', '==', auth.currentUser.uid),
            limit(30)
          )
        ),
      ];
      if (userRole === 'admin') {
        queries.push(
          getDocs(
            query(
              collection(db, 'notifications'),
              where('recipientId', '==', 'role:admin'),
              limit(40)
            )
          )
        );
      } else if (userRole !== 'customer') {
        queries.push(
          getDocs(
            query(
              collection(db, 'notifications'),
              where('recipientId', '==', `role:${userRole}`),
              limit(30)
            )
          )
        );
      }
      const snaps = await Promise.all(queries);
      const map = new Map<string, NotificationItem>();
      for (const s of snaps) {
        for (const d of s.docs) {
          map.set(d.id, d.data() as NotificationItem);
        }
      }
      setNotifications(sortByCreatedDesc(Array.from(map.values())));
    } catch (err) {
      console.warn('Notifications read warning:', err);
    }
  }, [userRole]);

  const markNotificationRead = useCallback(async (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    try {
      await updateDoc(doc(db, 'notifications', id), { read: true });
    } catch (err) {
      console.warn('Mark notification read warning:', err);
    }
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    const unread = notifications.filter((n) => !n.read);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      const batch = writeBatch(db);
      for (const n of unread.slice(0, 40)) {
        batch.update(doc(db, 'notifications', n.id), { read: true });
      }
      if (unread.length > 0) await batch.commit();
    } catch (err) {
      console.warn('Mark all notifications read warning:', err);
    }
  }, [notifications]);

  // Orders & Role-Aware Dashboard Data
  const refreshUserOrders = useCallback(async () => {
    if (!auth.currentUser) return;
    setLoadingOrders(true);
    try {
      const snap = await getDocs(
        query(collection(db, 'orders'), where('userId', '==', auth.currentUser.uid), limit(50))
      );
      setUserOrders(sortByCreatedDesc(snap.docs.map((d) => d.data() as Order)));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'orders');
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  const refreshAdminData = useCallback(async () => {
    if (!auth.currentUser || !isStaff) return;
    setLoadingAdminData(true);
    try {
      const [ordersSnap, staffSnap] = await Promise.all([
        getDocs(query(collection(db, 'orders'), limit(200))),
        getDocs(query(collection(db, 'staff'), limit(100))),
      ]);
      setAllOrders(sortByCreatedDesc(ordersSnap.docs.map((d) => d.data() as Order)));
      setStaffMembers(staffSnap.docs.map((d) => d.data() as StaffMember));

      if (isAdmin || userRole === 'support' || userRole === 'order_processing') {
        const usersSnap = await getDocs(query(collection(db, 'users'), limit(200)));
        setAllCustomers(usersSnap.docs.map((d) => d.data() as UserProfile));
      }

      if (isAdmin || userRole === 'support') {
        const msgSnap = await getDocs(query(collection(db, 'contactMessages'), limit(150)));
        setContactMessages(sortByCreatedDesc(msgSnap.docs.map((d) => d.data() as ContactMessage)));
      }

      if (isAdmin || userRole === 'inventory' || userRole === 'order_processing') {
        const invSnap = await getDocs(query(collection(db, 'inventoryLogs'), limit(100)));
        setInventoryLogs(sortByCreatedDesc(invSnap.docs.map((d) => d.data() as InventoryLog)));
      }

      if (isAdmin) {
        const actSnap = await getDocs(query(collection(db, 'activityLogs'), limit(100)));
        setActivityLogs(sortByCreatedDesc(actSnap.docs.map((d) => d.data() as ActivityLog)));
      }
    } catch (err) {
      console.warn('Admin/Staff data fetch warning:', err);
    } finally {
      setLoadingAdminData(false);
    }
  }, [isAdmin, isStaff, userRole]);

  useEffect(() => {
    if (authReady && firebaseUser) {
      refreshUserOrders().catch(() => {});
      refreshNotifications().catch(() => {});
    }
  }, [authReady, firebaseUser, refreshNotifications, refreshUserOrders]);

  useEffect(() => {
    if (authReady && firebaseUser && isStaff) {
      refreshAdminData().catch(() => {});
    }
  }, [authReady, firebaseUser, isStaff, refreshAdminData]);

  // Redirect after successful auth: customers -> previous shopping page OR homepage; staff/admin -> dashboard
  const redirectAfterAuth = useCallback((role: UserRole) => {
    if (role !== 'customer') {
      navigate({ page: 'admin', section: defaultDashboardSectionForRole(role) });
      return;
    }
    const prevShopping = lastShoppingRouteRef.current;
    lastShoppingRouteRef.current = null;
    if (prevShopping) {
      navigate(prevShopping);
    } else {
      navigate({ page: 'home' });
    }
  }, [navigate]);

  const loginWithEmail = useCallback(
    async (email: string, password: string, remember: boolean): Promise<UserRole> => {
      await setPersistence(
        auth,
        remember ? browserLocalPersistence : browserSessionPersistence
      );
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      const role = await resolveRole(cred.user);
      notify('Welcome back to SomMarket.', 'success');
      return role;
    },
    [notify, resolveRole]
  );

  const registerWithEmail = useCallback(
    async (fullName: string, email: string, password: string, phone = '') => {
      const cleanName = fullName.trim().slice(0, 100);
      const cleanEmail = email.trim();
      const cleanPhone = phone.trim().slice(0, 32);
      pendingRegistrationRef.current = { fullName: cleanName, phone: cleanPhone };
      try {
        await setPersistence(auth, browserLocalPersistence);
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        await updateProfile(cred.user, { displayName: cleanName });

        const userRef = doc(db, 'users', cred.user.uid);
        const existingSnap = await getDoc(userRef);
        let savedProfile: UserProfile;

        if (!existingSnap.exists()) {
          savedProfile = {
            uid: cred.user.uid,
            email: cred.user.email || cleanEmail,
            fullName: cleanName,
            phone: cleanPhone,
            photoURL: '',
            address: '',
            city: '',
            country: 'Somalia',
            postalCode: '',
            role: 'customer',
            newsletterOptIn: true,
            notificationsOptIn: true,
          };
          await setDoc(userRef, {
            ...savedProfile,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          const existing = existingSnap.data() as UserProfile;
          const needsUpdate =
            (cleanName && existing.fullName !== cleanName) ||
            (cleanPhone && existing.phone !== cleanPhone);
          if (needsUpdate) {
            await updateDoc(userRef, {
              fullName: cleanName || existing.fullName,
              phone: cleanPhone || existing.phone,
              updatedAt: serverTimestamp(),
            });
          }
          savedProfile = {
            ...existing,
            fullName: cleanName || existing.fullName,
            phone: cleanPhone || existing.phone,
            role: 'customer',
          };
        }

        sendEmailVerification(cred.user).catch(() => {});
        setProfile(savedProfile);
        setUserRole('customer');
        notify('Account created! Welcome to SomMarket.', 'success');
      } finally {
        pendingRegistrationRef.current = null;
      }
    },
    [notify]
  );

  const loginWithGoogle = useCallback(
    async (remember: boolean): Promise<UserRole> => {
      await setPersistence(
        auth,
        remember ? browserLocalPersistence : browserSessionPersistence
      );
      const cred = await signInWithPopup(auth, googleProvider);
      const role = await resolveRole(cred.user);
      notify('Signed in with Google.', 'success');
      return role;
    },
    [notify, resolveRole]
  );

  const logout = useCallback(async () => {
    await signOut(auth);
    lastShoppingRouteRef.current = null;
    setRoute({ page: 'home' });
    notify('You have been signed out.', 'info');
  }, [notify]);

  const requestPasswordReset = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const completePasswordReset = useCallback(async (oobCode: string, newPassword: string) => {
    await confirmPasswordReset(auth, oobCode.trim(), newPassword);
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
    notify('Verification email sent. Check your inbox.', 'success');
  }, [notify]);

  const changeAccountPassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      const user = auth.currentUser;
      if (!user || !user.email) throw new Error('Not signed in.');
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, credential);
      await updatePassword(user, newPassword);
      notify('Password updated successfully.', 'success');
    },
    [notify]
  );

  const updateUserProfile = useCallback(
    async (data: Partial<UserProfile>) => {
      const user = auth.currentUser;
      if (!user || !profile) throw new Error('Please sign in first.');
      const updatedFields = {
        fullName: (data.fullName ?? profile.fullName).slice(0, 100),
        phone: (data.phone ?? profile.phone).slice(0, 32),
        photoURL: (data.photoURL ?? profile.photoURL).slice(0, 600),
        address: (data.address ?? profile.address).slice(0, 240),
        city: (data.city ?? profile.city).slice(0, 80),
        country: (data.country ?? profile.country).slice(0, 80),
        postalCode: (data.postalCode ?? profile.postalCode).slice(0, 24),
        newsletterOptIn: data.newsletterOptIn ?? profile.newsletterOptIn,
        notificationsOptIn: data.notificationsOptIn ?? profile.notificationsOptIn,
        updatedAt: serverTimestamp(),
      };
      try {
        await updateDoc(doc(db, 'users', user.uid), updatedFields);
        if (data.fullName && data.fullName !== user.displayName) {
          updateProfile(user, { displayName: data.fullName }).catch(() => {});
        }
        const { updatedAt: _u, ...plain } = updatedFields;
        setProfile({ ...profile, ...plain, updatedAt: new Date() });
        notify('Profile updated.', 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
      }
    },
    [notify, profile]
  );

  // Completely reset old catalog & populate official 10-category, 42-product catalog permanently in Firestore.
  // Idempotent (fixed doc IDs), preserves customers/staff/admins/orders/payments/messages/coupons/settings.
  // Archives any old product referenced by existing orders instead of deleting it.
  const resetAndReplaceCatalog = useCallback(async () => {
    if (!isAdmin) {
      const msg = 'Admin privileges are required to reset and populate the catalog.';
      setCatalogResetState({ running: false, step: '', progress: 0, lastSummary: '', error: msg });
      notify(msg, 'error');
      throw new Error(msg);
    }
    setCatalogResetState({
      running: true,
      step: 'Scanning existing catalog and order history...',
      progress: 12,
      lastSummary: '',
      error: '',
    });
    try {
      const [existingOrdersSnap, existingCatsSnap, existingProdsSnap, settingsSnap] =
        await Promise.all([
          getDocs(collection(db, 'orders')),
          getDocs(collection(db, 'categories')),
          getDocs(collection(db, 'products')),
          getDoc(doc(db, 'storeSettings', 'main')),
        ]);

      const referencedProductIds = new Set<string>();
      for (const orderDoc of existingOrdersSnap.docs) {
        const orderData = orderDoc.data() as Order;
        for (const item of orderData.items || []) {
          if (item.productId) referencedProductIds.add(item.productId);
        }
      }

      const nextCatIds = new Set(OFFICIAL_CATEGORIES.map((c) => c.id));
      const nextProdIds = new Set(OFFICIAL_PRODUCTS.map((p) => p.id));

      const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];
      let deletedCategories = 0;
      let deletedProducts = 0;
      let archivedProducts = 0;

      for (const catDoc of existingCatsSnap.docs) {
        if (!nextCatIds.has(catDoc.id)) {
          ops.push((b) => b.delete(doc(db, 'categories', catDoc.id)));
          deletedCategories += 1;
        }
      }

      for (const prodDoc of existingProdsSnap.docs) {
        if (!nextProdIds.has(prodDoc.id)) {
          if (referencedProductIds.has(prodDoc.id)) {
            ops.push((b) =>
              b.update(doc(db, 'products', prodDoc.id), {
                isActive: false,
                isFeatured: false,
                isBestSeller: false,
                isNewArrival: false,
                updatedAt: serverTimestamp(),
              })
            );
            archivedProducts += 1;
          } else {
            ops.push((b) => b.delete(doc(db, 'products', prodDoc.id)));
            deletedProducts += 1;
          }
        }
      }

      for (const cat of OFFICIAL_CATEGORIES) {
        const cleanCat = stripUndefined({
          ...cat,
          description: cat.description || '',
          imageUrl: cat.imageUrl || '',
          subcategories: cat.subcategories || [],
        });
        ops.push((b) =>
          b.set(doc(db, 'categories', cat.id), {
            ...cleanCat,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      }

      for (const prod of OFFICIAL_PRODUCTS) {
        const cleanProd = stripUndefined({
          ...prod,
          subcategory: prod.subcategory || '',
          warranty: prod.warranty || '',
          shortDescription: prod.shortDescription || '',
          description: prod.description || '',
          imageUrl: prod.imageUrl || '',
          images: (prod.images || []).filter(Boolean),
          specs: prod.specs || [],
          variants: prod.variants || [],
          variations: (prod.variations || []).map((v) => ({
            ...v,
            imageUrl: v.imageUrl || '',
          })),
        });
        ops.push((b) =>
          b.set(doc(db, 'products', prod.id), {
            ...cleanProd,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      }

      ops.push((b) =>
        b.set(doc(db, 'storeSettings', 'catalog_state'), {
          version: CATALOG_SCHEMA_VERSION,
          categoriesCount: OFFICIAL_CATEGORIES.length,
          productsCount: OFFICIAL_PRODUCTS.length,
          updatedAt: serverTimestamp(),
        })
      );

      if (!settingsSnap.exists()) {
        ops.push((b) =>
          b.set(doc(db, 'storeSettings', 'main'), {
            ...stripUndefined(DEFAULT_STORE_SETTINGS),
            updatedAt: serverTimestamp(),
          })
        );
      }

      setCatalogResetState((prev) => ({
        ...prev,
        step: `Saving ${OFFICIAL_CATEGORIES.length} categories and ${OFFICIAL_PRODUCTS.length} products to Firestore...`,
        progress: 40,
      }));

      // Commit in safe chunks (Firestore hard limit is 500 ops per WriteBatch)
      const CHUNK_SIZE = 350;
      const totalBatches = Math.max(1, Math.ceil(ops.length / CHUNK_SIZE));
      for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
        const batchNum = Math.floor(i / CHUNK_SIZE) + 1;
        setCatalogResetState((prev) => ({
          ...prev,
          step: `Writing Firestore batch ${batchNum} of ${totalBatches}...`,
          progress: 40 + Math.round((batchNum / totalBatches) * 40),
        }));
        const batch = writeBatch(db);
        const slice = ops.slice(i, i + CHUNK_SIZE);
        for (const fn of slice) fn(batch);
        await batch.commit();
      }

      setCatalogResetState((prev) => ({
        ...prev,
        step: 'Verifying saved categories and products from Firestore...',
        progress: 88,
      }));

      await refreshCatalog();

      // Verify actual document counts persisted in Firestore
      const [verifyCats, verifyProds] = await Promise.all([
        getDocs(query(collection(db, 'categories'), limit(100))),
        getDocs(query(collection(db, 'products'), limit(300))),
      ]);
      const savedCats = verifyCats.size;
      const savedActiveProds = verifyProds.docs.filter(
        (d) => (d.data() as Product).isActive
      ).length;

      const summary = `Verified in Firestore: ${savedCats} categories and ${savedActiveProds} active products saved (removed ${deletedCategories} old categories & ${deletedProducts} unused products${
        archivedProducts > 0 ? `, archived ${archivedProducts} order-linked products` : ''
      }). Accounts and orders preserved.`;

      setCatalogResetState({
        running: false,
        step: 'Complete',
        progress: 100,
        lastSummary: summary,
        error: '',
      });

      await logActivity(
        'Reset and replaced catalog',
        'catalog',
        CATALOG_SCHEMA_VERSION,
        summary
      );
      notify(summary, 'success');
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : 'Failed to update Firestore catalog.';
      setCatalogResetState({
        running: false,
        step: '',
        progress: 0,
        lastSummary: '',
        error: msg,
      });
      notify(`Catalog update failed: ${msg.slice(0, 140)}`, 'error');
      handleFirestoreError(error, OperationType.WRITE, 'catalog-reset');
    }
  }, [isAdmin, logActivity, notify, refreshCatalog]);

  // Non-destructive upsert of official catalog categories & products (preserves custom products, accounts, staff, orders, payments)
  const syncOfficialCatalogInPlace = useCallback(async () => {
    if (!isAdmin) return;
    setCatalogResetState({
      running: true,
      step: 'Updating official product photos and variations in Firestore...',
      progress: 25,
      lastSummary: '',
      error: '',
    });
    try {
      const ops: Array<(batch: ReturnType<typeof writeBatch>) => void> = [];

      for (const cat of OFFICIAL_CATEGORIES) {
        const cleanCat = stripUndefined({
          ...cat,
          description: cat.description || '',
          imageUrl: cat.imageUrl || '',
          subcategories: cat.subcategories || [],
        });
        ops.push((b) =>
          b.set(
            doc(db, 'categories', cat.id),
            {
              ...cleanCat,
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          )
        );
      }

      for (const prod of OFFICIAL_PRODUCTS) {
        const cleanProd = stripUndefined({
          ...prod,
          subcategory: prod.subcategory || '',
          warranty: prod.warranty || '',
          shortDescription: prod.shortDescription || '',
          description: prod.description || '',
          imageUrl: prod.imageUrl || '',
          images: (prod.images || []).filter(Boolean),
          specs: prod.specs || [],
          variants: prod.variants || [],
          variations: (prod.variations || []).map((v) => ({
            ...v,
            sku: v.sku || '',
            isAvailable: v.isAvailable !== false,
            imageUrl: v.imageUrl || '',
          })),
        });
        ops.push((b) =>
          b.set(
            doc(db, 'products', prod.id),
            {
              ...cleanProd,
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          )
        );
      }

      ops.push((b) =>
        b.set(doc(db, 'storeSettings', 'catalog_state'), {
          version: CATALOG_SCHEMA_VERSION,
          categoriesCount: OFFICIAL_CATEGORIES.length,
          productsCount: OFFICIAL_PRODUCTS.length,
          updatedAt: serverTimestamp(),
        })
      );

      const CHUNK_SIZE = 350;
      for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
        const batch = writeBatch(db);
        ops.slice(i, i + CHUNK_SIZE).forEach((fn) => fn(batch));
        await batch.commit();
      }

      await refreshCatalog();

      const summary = `Synced ${OFFICIAL_CATEGORIES.length} categories and ${OFFICIAL_PRODUCTS.length} official products with exact photos and color/size variations. Custom products, accounts, and orders preserved.`;
      setCatalogResetState({
        running: false,
        step: 'Complete',
        progress: 100,
        lastSummary: summary,
        error: '',
      });
      await logActivity('Synced official catalog images & variations', 'catalog', CATALOG_SCHEMA_VERSION, summary);
      notify(summary, 'success');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to sync catalog updates.';
      setCatalogResetState({
        running: false,
        step: '',
        progress: 0,
        lastSummary: '',
        error: msg,
      });
      notify(`Catalog sync failed: ${msg.slice(0, 140)}`, 'error');
      handleFirestoreError(error, OperationType.WRITE, 'catalog-sync');
    }
  }, [isAdmin, logActivity, notify, refreshCatalog]);

  // One-time safe non-destructive upgrade: when the verified admin opens the app and catalog_state is behind
  // CATALOG_SCHEMA_VERSION, upsert the official catalog images & variations without deleting custom products or orders.
  useEffect(() => {
    if (
      authReady &&
      isAdmin &&
      !loadingCatalog &&
      catalogVersion !== CATALOG_SCHEMA_VERSION &&
      !catalogResetState.running &&
      autoUpgradeTriggeredRef.current !== CATALOG_SCHEMA_VERSION
    ) {
      autoUpgradeTriggeredRef.current = CATALOG_SCHEMA_VERSION;
      void syncOfficialCatalogInPlace().catch(() => {
        // Error is captured in catalogResetState.error and shown via toast/banner
      });
    }
  }, [
    authReady,
    isAdmin,
    loadingCatalog,
    catalogVersion,
    catalogResetState.running,
    syncOfficialCatalogInPlace,
  ]);

  // Cart & Wishlist
  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );

  const addToCart = useCallback(
    async (
      product: Product,
      quantity = 1,
      variant?: string,
      variation?: ProductVariation
    ) => {
      if (variation && variation.isAvailable === false) {
        notify('Selected option is currently unavailable.', 'error');
        return;
      }
      const availableStock = variation ? variation.stock : product.stock;
      if (availableStock <= 0) {
        notify('Selected option is currently out of stock.', 'error');
        return;
      }

      const chosenColor = variation?.color?.trim() || '';
      const chosenSize = variation?.storageOrSize?.trim() || '';
      const chosenSku = variation?.sku?.trim() || product.sku || '';
      const chosenVariant = (
        variation?.label ||
        [chosenColor, chosenSize].filter(Boolean).join(' · ') ||
        variant ||
        product.variants[0] ||
        'Standard'
      ).slice(0, 80);
      const chosenPrice = variation ? variation.price : product.price;
      const chosenImage = variation?.imageUrl || product.imageUrl;
      const variantSlug = (variation?.id || chosenVariant)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
      const itemId = `${product.id}-${variantSlug || 'default'}`.slice(0, 140);

      const existingItem = cart.find((i) => i.id === itemId);
      const nextQty = Math.min(availableStock, Math.min(99, (existingItem?.quantity || 0) + quantity));

      const nextItem: CartItem = {
        id: itemId,
        productId: product.id,
        productName: product.name,
        price: chosenPrice,
        compareAtPrice: product.compareAtPrice || 0,
        imageUrl: chosenImage || '',
        categoryName: product.categoryName || '',
        variant: chosenVariant,
        color: chosenColor,
        size: chosenSize,
        variationSku: chosenSku,
        variationId: variation?.id || '',
        quantity: nextQty,
      };

      setCart((prev) => {
        const exists = prev.some((i) => i.id === itemId);
        return exists ? prev.map((i) => (i.id === itemId ? nextItem : i)) : [...prev, nextItem];
      });
      setLastAddedItem(nextItem);

      if (auth.currentUser) {
        try {
          if (existingItem) {
            await updateDoc(doc(db, 'users', auth.currentUser.uid, 'cart', itemId), {
              quantity: nextQty,
              price: chosenPrice,
              compareAtPrice: product.compareAtPrice || 0,
              imageUrl: chosenImage || '',
              variant: chosenVariant,
              color: chosenColor,
              size: chosenSize,
              variationSku: chosenSku,
              variationId: variation?.id || '',
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(doc(db, 'users', auth.currentUser.uid, 'cart', itemId), {
              ...stripUndefined(nextItem),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `users/${auth.currentUser.uid}/cart/${itemId}`);
        }
      }

      notify(
        `Added ${quantity} × "${product.name}"${chosenVariant ? ` (${chosenVariant})` : ''} to your bag.`,
        'success'
      );
      setCartDrawerOpen(true);
    },
    [cart, notify]
  );

  const updateCartQuantity = useCallback(
    async (itemId: string, quantity: number) => {
      const target = cart.find((i) => i.id === itemId);
      if (!target) return;
      const product = products.find((p) => p.id === target.productId);
      const variation = product?.variations?.find((v) => v.id === target.variationId);
      const maxStock = variation ? variation.stock : product ? product.stock : 99;
      if (maxStock <= 0) {
        notify('This item is out of stock.', 'error');
        return;
      }
      const clamped = Math.max(1, Math.min(maxStock, Math.min(99, quantity)));
      setCart((prev) => prev.map((i) => (i.id === itemId ? { ...i, quantity: clamped } : i)));

      if (auth.currentUser) {
        try {
          await updateDoc(doc(db, 'users', auth.currentUser.uid, 'cart', itemId), {
            quantity: clamped,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `users/${auth.currentUser.uid}/cart/${itemId}`);
        }
      }
    },
    [cart, notify, products]
  );

  const removeFromCart = useCallback(
    async (itemId: string) => {
      setCart((prev) => prev.filter((i) => i.id !== itemId));
      if (auth.currentUser) {
        try {
          await deleteDoc(doc(db, 'users', auth.currentUser.uid, 'cart', itemId));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, `users/${auth.currentUser.uid}/cart/${itemId}`);
        }
      }
      notify('Removed item from bag.', 'info');
    },
    [notify]
  );

  const clearCart = useCallback(async () => {
    const itemsCopy = [...cart];
    setCart([]);
    if (auth.currentUser && itemsCopy.length > 0) {
      const batch = writeBatch(db);
      for (const item of itemsCopy) {
        batch.delete(doc(db, 'users', auth.currentUser.uid, 'cart', item.id));
      }
      await batch.commit();
    } else {
      localStorage.removeItem(GUEST_CART_KEY);
    }
  }, [cart]);

  const isInWishlist = useCallback(
    (productId: string) => wishlist.some((w) => w.productId === productId),
    [wishlist]
  );

  const toggleWishlist = useCallback(
    async (product: Product) => {
      const exists = wishlist.some((w) => w.productId === product.id);
      if (exists) {
        setWishlist((prev) => prev.filter((w) => w.productId !== product.id));
        if (auth.currentUser) {
          try {
            await deleteDoc(doc(db, 'users', auth.currentUser.uid, 'wishlist', product.id));
          } catch (error) {
            handleFirestoreError(error, OperationType.DELETE, `users/${auth.currentUser.uid}/wishlist/${product.id}`);
          }
        }
        notify('Removed from wishlist.', 'info');
      } else {
        const entry: WishlistItem = {
          productId: product.id,
          productName: product.name,
          price: product.price,
          compareAtPrice: product.compareAtPrice || 0,
          imageUrl: product.imageUrl,
          categoryName: product.categoryName,
        };
        setWishlist((prev) => [...prev, entry]);
        if (auth.currentUser) {
          try {
            await setDoc(doc(db, 'users', auth.currentUser.uid, 'wishlist', product.id), {
              ...entry,
              addedAt: serverTimestamp(),
            });
          } catch (error) {
            handleFirestoreError(error, OperationType.CREATE, `users/${auth.currentUser.uid}/wishlist/${product.id}`);
          }
        }
        notify(`Saved "${product.name}" to wishlist.`, 'success');
      }
    },
    [notify, wishlist]
  );

  // Coupon validation
  const validateCoupon = useCallback(
    (code: string, subtotal: number) => {
      const normalized = code.trim().toUpperCase();
      if (!normalized) return { coupon: null, discount: 0, error: 'Enter a coupon code.' };
      const match = coupons.find((c) => c.code.toUpperCase() === normalized && c.active);
      if (!match) return { coupon: null, discount: 0, error: 'Invalid or expired coupon code.' };
      if (subtotal < match.minOrderAmount) {
        return {
          coupon: null,
          discount: 0,
          error: `Minimum order of $${match.minOrderAmount} required for ${match.code}.`,
        };
      }
      const discount =
        match.discountType === 'percent'
          ? Number(((subtotal * match.value) / 100).toFixed(2))
          : Math.min(subtotal, match.value);
      return { coupon: match, discount };
    },
    [coupons]
  );

  const saveCoupon = useCallback(
    async (coupon: Omit<Coupon, 'createdAt' | 'updatedAt'>, isNew: boolean) => {
      if (!isAdmin) throw new Error('Admin access required.');
      const refDoc = doc(db, 'coupons', coupon.id);
      const snap = await getDoc(refDoc);
      const cleanCoupon = stripUndefined(coupon);
      if (isNew || !snap.exists()) {
        await setDoc(refDoc, { ...cleanCoupon, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      } else {
        await updateDoc(refDoc, { ...cleanCoupon, updatedAt: serverTimestamp() });
      }
      await refreshCatalog();
      await logActivity(isNew ? 'Created coupon' : 'Updated coupon', 'coupon', coupon.id, coupon.code);
      notify(isNew ? `Coupon ${coupon.code} created.` : `Coupon ${coupon.code} updated.`, 'success');
    },
    [isAdmin, logActivity, notify, refreshCatalog]
  );

  const deleteCoupon = useCallback(
    async (couponId: string) => {
      if (!isAdmin) throw new Error('Admin access required.');
      await deleteDoc(doc(db, 'coupons', couponId));
      await refreshCatalog();
      notify('Coupon deleted.', 'info');
    },
    [isAdmin, notify, refreshCatalog]
  );

  // Order Placement (with duplicate-order guard, stock verification, low-stock & admin notifications)
  const placeOrder = useCallback(
    async (payload: CheckoutPayload): Promise<Order> => {
      const user = auth.currentUser;
      if (!user) throw new Error('Please sign in to place your order.');
      if (cart.length === 0) throw new Error('Your shopping bag is empty.');
      if (isPlacingOrderRef.current) throw new Error('Your order is already being submitted.');

      // Live stock validation before write
      for (const item of cart) {
        const prod = products.find((p) => p.id === item.productId);
        if (!prod || !prod.isActive) {
          throw new Error(`"${item.productName}" is no longer available.`);
        }
        const vari = prod.variations?.find((v) => v.id === item.variationId);
        if (vari && vari.isAvailable === false) {
          throw new Error(`"${item.productName} (${item.variant})" is no longer available.`);
        }
        const avail = vari ? vari.stock : prod.stock;
        if (item.quantity > avail) {
          throw new Error(
            `Only ${avail} unit(s) of "${item.productName} (${item.variant})" are currently available.`
          );
        }
      }

      isPlacingOrderRef.current = true;
      try {
        const orderId = safeId('ord');
        const orderNumber = `SM-${Date.now().toString().slice(-6)}${Math.floor(Math.random() * 90 + 10)}`;

        const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
        const shippingFee =
          subtotal >= storeSettings.freeShippingThreshold ? 0 : storeSettings.standardShippingFee;
        const couponRes = payload.couponCode
          ? validateCoupon(payload.couponCode, subtotal)
          : { coupon: null, discount: 0 };
        const discountAmount = couponRes.discount;
        const taxable = Math.max(0, subtotal - discountAmount);
        const taxAmount = Number(((taxable * storeSettings.taxRatePercent) / 100).toFixed(2));
        const total = Number((taxable + shippingFee + taxAmount).toFixed(2));

        const estDate = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
        });

        const initialEvent: OrderStatusEvent = {
          status: 'Pending',
          note: 'Order submitted by customer.',
          actorName: payload.customerName,
          timestamp: new Date().toISOString(),
        };

        const orderDoc: Order = {
          id: orderId,
          orderNumber,
          userId: user.uid,
          customerName: payload.customerName,
          customerEmail: payload.customerEmail,
          customerPhone: payload.customerPhone,
          shippingAddress: payload.shippingAddress,
          shippingCity: payload.shippingCity,
          shippingCountry: payload.shippingCountry,
          shippingPostalCode: payload.shippingPostalCode || '',
          paymentMethod: payload.paymentMethod,
          paymentReference: payload.paymentReference || '',
          paymentStatus: 'Pending',
          status: 'Pending',
          items: cart.map((item) => ({
            productId: item.productId,
            productName: item.productName,
            price: item.price,
            quantity: item.quantity,
            variant: item.variant || '',
            color: item.color || '',
            size: item.size || '',
            variationSku: item.variationSku || '',
            variationId: item.variationId || '',
            imageUrl: item.imageUrl || '',
          })),
          subtotal,
          shippingFee,
          taxAmount,
          discountAmount,
          couponCode: couponRes.coupon?.code || '',
          total,
          trackingNote: 'Order received and awaiting confirmation by SomMarket.',
          estimatedDelivery: estDate,
          assignedProcessorId: '',
          assignedProcessorName: '',
          assignedDeliveryId: '',
          assignedDeliveryName: '',
          statusHistory: [initialEvent],
        };

        const batch = writeBatch(db);
        batch.set(doc(db, 'orders', orderId), {
          ...stripUndefined(orderDoc),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        const lowStockAlerts: Product[] = [];

        if (catalogIsSeeded) {
          for (const item of cart) {
            const prod = products.find((p) => p.id === item.productId);
            if (!prod) continue;
            const newStock = Math.max(0, prod.stock - item.quantity);
            const nextVariations = prod.variations?.map((v) =>
              v.id === item.variationId ? { ...v, stock: Math.max(0, v.stock - item.quantity) } : v
            );
            batch.update(doc(db, 'products', prod.id), {
              stock: newStock,
              salesCount: (prod.salesCount || 0) + item.quantity,
              ...(nextVariations ? { variations: nextVariations } : {}),
              updatedAt: serverTimestamp(),
            });
            const logId = safeId('inv');
            batch.set(doc(db, 'inventoryLogs', logId), {
              id: logId,
              productId: prod.id,
              productName: prod.name,
              sku: prod.sku,
              previousStock: prod.stock,
              newStock,
              delta: -item.quantity,
              reason: `Order ${orderNumber} placed`,
              actorName: payload.customerName,
              createdAt: serverTimestamp(),
            });
            if (newStock <= prod.lowStockThreshold) {
              lowStockAlerts.push({ ...prod, stock: newStock });
            }
          }

          if (couponRes.coupon) {
            batch.update(doc(db, 'coupons', couponRes.coupon.id), {
              usageCount: (couponRes.coupon.usageCount || 0) + 1,
              updatedAt: serverTimestamp(),
            });
          }
        }

        for (const item of cart) {
          batch.delete(doc(db, 'users', user.uid, 'cart', item.id));
        }

        await batch.commit();

        // Dispatch notifications
        await createNotification({
          recipientId: 'role:admin',
          recipientRole: 'admin',
          type: 'new_order',
          title: `New Order ${orderNumber}`,
          message: `${payload.customerName} ordered ${cart.reduce((s, i) => s + i.quantity, 0)} item(s) totaling ${storeSettings.currencySymbol}${total.toFixed(2)}.`,
          linkPage: 'admin',
          linkRef: 'orders',
        });

        for (const lowProd of lowStockAlerts) {
          await createNotification({
            recipientId: 'role:inventory',
            recipientRole: 'inventory',
            type: 'low_stock',
            title: `Low Stock: ${lowProd.name}`,
            message: `Only ${lowProd.stock} unit(s) remaining (${lowProd.sku}).`,
            linkPage: 'admin',
            linkRef: 'inventory',
          });
        }

        const localCreatedOrder: Order = {
          ...orderDoc,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        setCart([]);
        setUserOrders((prev) => [localCreatedOrder, ...prev]);
        if (isStaff) setAllOrders((prev) => [localCreatedOrder, ...prev]);
        setProducts((prev) =>
          prev.map((p) => {
            const bought = cart.filter((c) => c.productId === p.id);
            if (bought.length === 0) return p;
            const qtySum = bought.reduce((s, b) => s + b.quantity, 0);
            return {
              ...p,
              stock: Math.max(0, p.stock - qtySum),
              salesCount: (p.salesCount || 0) + qtySum,
            };
          })
        );

        notify(`Order ${orderNumber} placed successfully.`, 'success');
        return localCreatedOrder;
      } finally {
        isPlacingOrderRef.current = false;
      }
    },
    [
      cart,
      catalogIsSeeded,
      createNotification,
      isStaff,
      notify,
      products,
      storeSettings.currencySymbol,
      storeSettings.freeShippingThreshold,
      storeSettings.standardShippingFee,
      storeSettings.taxRatePercent,
      validateCoupon,
    ]
  );

  // Cancel own order + automatic stock restoration
  const cancelOwnOrder = useCallback(
    async (orderId: string) => {
      if (!auth.currentUser) throw new Error('Sign in required.');
      const target = userOrders.find((o) => o.id === orderId);
      if (!target) return;
      const nextHistory: OrderStatusEvent[] = [
        ...(target.statusHistory || []),
        {
          status: 'Cancelled',
          note: 'Cancelled by customer prior to dispatch.',
          actorName: profile?.fullName || 'Customer',
          timestamp: new Date().toISOString(),
        },
      ];
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'orders', orderId), {
          status: 'Cancelled',
          trackingNote: 'Cancelled by customer prior to dispatch.',
          statusHistory: nextHistory.slice(-30),
          updatedAt: serverTimestamp(),
        });

        // Restore stock if catalog is seeded
        if (catalogIsSeeded) {
          for (const item of target.items) {
            const prod = products.find((p) => p.id === item.productId);
            if (prod) {
              const restored = prod.stock + item.quantity;
              batch.update(doc(db, 'products', prod.id), {
                stock: restored,
                updatedAt: serverTimestamp(),
              });
              const logId = safeId('inv');
              batch.set(doc(db, 'inventoryLogs', logId), {
                id: logId,
                productId: prod.id,
                productName: prod.name,
                sku: prod.sku,
                previousStock: prod.stock,
                newStock: restored,
                delta: item.quantity,
                reason: `Restored from cancelled order ${target.orderNumber}`,
                actorName: profile?.fullName || 'Customer',
                createdAt: serverTimestamp(),
              });
            }
          }
        }
        await batch.commit();

        await createNotification({
          recipientId: 'role:admin',
          recipientRole: 'admin',
          type: 'order_cancelled',
          title: `Order Cancelled: ${target.orderNumber}`,
          message: `Cancelled by ${target.customerName}. Stock automatically restored.`,
          linkPage: 'admin',
          linkRef: 'orders',
        });

        setUserOrders((prev) =>
          prev.map((o) =>
            o.id === orderId
              ? { ...o, status: 'Cancelled', trackingNote: 'Cancelled by customer prior to dispatch.', statusHistory: nextHistory }
              : o
          )
        );
        notify('Order cancelled and stock restored.', 'info');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
      }
    },
    [catalogIsSeeded, createNotification, notify, products, profile?.fullName, userOrders]
  );

  const trackOrderByNumber = useCallback(
    async (orderNumber: string): Promise<Order | null> => {
      const normalized = orderNumber.trim().toUpperCase();
      const localMatch = [...userOrders, ...allOrders].find(
        (o) => o.orderNumber.toUpperCase() === normalized
      );
      if (localMatch) return localMatch;
      if (!auth.currentUser) return null;
      try {
        const q = isStaff
          ? query(collection(db, 'orders'), where('orderNumber', '==', normalized), limit(1))
          : query(
              collection(db, 'orders'),
              where('userId', '==', auth.currentUser.uid),
              where('orderNumber', '==', normalized),
              limit(1)
            );
        const snap = await getDocs(q);
        return snap.empty ? null : (snap.docs[0].data() as Order);
      } catch {
        return null;
      }
    },
    [allOrders, isStaff, userOrders]
  );

  const fetchProductReviews = useCallback(async (productId: string): Promise<Review[]> => {
    try {
      const snap = await getDocs(query(collection(db, 'products', productId, 'reviews'), limit(25)));
      return snap.docs.map((d) => d.data() as Review);
    } catch {
      return [];
    }
  }, []);

  const submitProductReview = useCallback(
    async (productId: string, rating: number, comment: string) => {
      const user = auth.currentUser;
      if (!user) throw new Error('Sign in to leave a review.');
      if (!catalogIsSeeded) {
        throw new Error('The store catalog has not been initialized in Firestore yet.');
      }
      const reviewId = safeId('rev');
      try {
        await setDoc(doc(db, 'products', productId, 'reviews', reviewId), {
          id: reviewId,
          productId,
          userId: user.uid,
          authorName: (profile?.fullName || user.displayName || 'Verified Shopper').slice(0, 100),
          rating,
          comment: comment.trim().slice(0, 800),
          createdAt: serverTimestamp(),
        });
        notify('Thank you for reviewing this product!', 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `products/${productId}/reviews/${reviewId}`);
      }
    },
    [catalogIsSeeded, notify, profile]
  );

  // Contact Us Support Messages
  const submitContactMessage = useCallback(
    async (input: {
      fullName: string;
      email: string;
      phone: string;
      subject: string;
      message: string;
      orderNumber?: string;
    }) => {
      const id = safeId('msg');
      const docData = {
        id,
        userId: auth.currentUser?.uid || '',
        fullName: input.fullName.trim().slice(0, 100),
        email: input.email.trim().slice(0, 160),
        phone: input.phone.trim().slice(0, 32),
        subject: input.subject.trim().slice(0, 140),
        message: input.message.trim().slice(0, 2000),
        orderNumber: (input.orderNumber || '').trim().slice(0, 40),
        status: 'New' as MessageStatus,
        adminReply: '',
        repliedBy: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(doc(db, 'contactMessages', id), docData);
        if (auth.currentUser) {
          await createNotification({
            recipientId: 'role:admin',
            recipientRole: 'admin',
            type: 'new_message',
            title: `New Support Message: ${docData.subject}`,
            message: `${docData.fullName} (${docData.email}) sent a message.`,
            linkPage: 'admin',
            linkRef: 'messages',
          });
          await createNotification({
            recipientId: 'role:support',
            recipientRole: 'support',
            type: 'new_message',
            title: `New Support Inquiry`,
            message: `${docData.fullName}: ${docData.subject}`,
            linkPage: 'admin',
            linkRef: 'messages',
          });
        }
        notify('Your message has been sent. Our support team will respond shortly.', 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `contactMessages/${id}`);
      }
    },
    [createNotification, notify]
  );

  const replyContactMessage = useCallback(
    async (messageId: string, reply: string, status: MessageStatus) => {
      if (!isAdmin && userRole !== 'support') throw new Error('Support permission required.');
      const target = contactMessages.find((m) => m.id === messageId);
      const actor = profile?.fullName || 'Support Team';
      try {
        await updateDoc(doc(db, 'contactMessages', messageId), {
          adminReply: reply.trim().slice(0, 2000),
          status,
          repliedBy: actor,
          updatedAt: serverTimestamp(),
        });
        setContactMessages((prev) =>
          prev.map((m) =>
            m.id === messageId
              ? { ...m, adminReply: reply.trim(), status, repliedBy: actor, updatedAt: new Date() }
              : m
          )
        );
        if (target?.userId) {
          await createNotification({
            recipientId: target.userId,
            recipientRole: 'customer',
            type: 'support_reply',
            title: `Reply to "${target.subject}"`,
            message: reply.trim().slice(0, 140),
            linkPage: 'contact',
            linkRef: target.orderNumber || '',
          });
        }
        await logActivity('Replied to support message', 'message', messageId, `Status: ${status}`);
        notify('Reply saved and customer notified.', 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `contactMessages/${messageId}`);
      }
    },
    [contactMessages, createNotification, isAdmin, logActivity, notify, profile?.fullName, userRole]
  );

  // Admin & Staff Catalog Mutations
  const saveCategory = useCallback(
    async (cat: Omit<Category, 'createdAt' | 'updatedAt'>, isNew: boolean) => {
      if (!isAdmin) throw new Error('Admin access required.');
      const catRef = doc(db, 'categories', cat.id);
      const cleanCat = stripUndefined({
        ...cat,
        description: cat.description || '',
        imageUrl: cat.imageUrl || '',
        subcategories: cat.subcategories || [],
      });
      try {
        const snap = await getDoc(catRef);
        if (isNew || !snap.exists()) {
          await setDoc(catRef, { ...cleanCat, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
        } else {
          await updateDoc(catRef, { ...cleanCat, updatedAt: serverTimestamp() });
        }
        await refreshCatalog();
        await logActivity(isNew ? 'Created category' : 'Updated category', 'category', cat.id, cat.name);
        notify(isNew ? 'Category added.' : 'Category updated.', 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `categories/${cat.id}`);
      }
    },
    [isAdmin, logActivity, notify, refreshCatalog]
  );

  const toggleCategoryActive = useCallback(
    async (categoryId: string, isActive: boolean) => {
      if (!isAdmin) throw new Error('Admin access required.');
      try {
        await updateDoc(doc(db, 'categories', categoryId), {
          isActive,
          updatedAt: serverTimestamp(),
        });
        await refreshCatalog();
        await logActivity(
          isActive ? 'Restored category' : 'Archived category',
          'category',
          categoryId,
          `Visibility set to ${isActive ? 'Active' : 'Archived'}`
        );
        notify(isActive ? 'Category restored to storefront.' : 'Category archived (hidden from shoppers).', 'info');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `categories/${categoryId}`);
      }
    },
    [isAdmin, logActivity, notify, refreshCatalog]
  );

  const deleteCategory = useCallback(
    async (categoryId: string) => {
      if (!isAdmin) throw new Error('Admin access required.');
      await deleteDoc(doc(db, 'categories', categoryId));
      await refreshCatalog();
      await logActivity('Deleted category', 'category', categoryId, 'Removed category');
      notify('Category removed.', 'info');
    },
    [isAdmin, logActivity, notify, refreshCatalog]
  );

  const saveProduct = useCallback(
    async (prod: Omit<Product, 'createdAt' | 'updatedAt'>, isNew: boolean) => {
      if (!isAdmin) throw new Error('Admin access required.');
      const prodRef = doc(db, 'products', prod.id);
      const cleanProd = stripUndefined({
        ...prod,
        subcategory: prod.subcategory || '',
        warranty: prod.warranty || '',
        shortDescription: prod.shortDescription || '',
        description: prod.description || '',
        imageUrl: prod.imageUrl || '',
        images: (prod.images || []).filter(Boolean),
        specs: prod.specs || [],
        variants: prod.variants || [],
        variations: (prod.variations || []).map((v) => ({
          ...v,
          imageUrl: v.imageUrl || '',
        })),
      });
      try {
        const snap = await getDoc(prodRef);
        if (isNew || !snap.exists()) {
          await setDoc(prodRef, { ...cleanProd, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
        } else {
          await updateDoc(prodRef, { ...cleanProd, updatedAt: serverTimestamp() });
        }
        await refreshCatalog();
        await logActivity(isNew ? 'Created product' : 'Updated product', 'product', prod.id, prod.name);
        notify(isNew ? 'Product added to storefront.' : 'Product updated.', 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `products/${prod.id}`);
      }
    },
    [isAdmin, logActivity, notify, refreshCatalog]
  );

  const toggleProductActive = useCallback(
    async (productId: string, isActive: boolean) => {
      if (!isAdmin) throw new Error('Admin access required.');
      try {
        await updateDoc(doc(db, 'products', productId), {
          isActive,
          updatedAt: serverTimestamp(),
        });
        await refreshCatalog();
        await logActivity(
          isActive ? 'Restored product' : 'Archived product',
          'product',
          productId,
          `Visibility set to ${isActive ? 'Active' : 'Archived'}`
        );
        notify(isActive ? 'Product restored to storefront.' : 'Product archived (order history preserved).', 'info');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `products/${productId}`);
      }
    },
    [isAdmin, logActivity, notify, refreshCatalog]
  );

  const deleteProduct = useCallback(
    async (productId: string) => {
      if (!isAdmin) throw new Error('Admin access required.');
      const usedInOrder = allOrders.some((o) =>
        o.items.some((item) => item.productId === productId)
      );
      if (usedInOrder) {
        await updateDoc(doc(db, 'products', productId), {
          isActive: false,
          isFeatured: false,
          isBestSeller: false,
          isNewArrival: false,
          updatedAt: serverTimestamp(),
        });
        await refreshCatalog();
        await logActivity('Archived product', 'product', productId, 'Archived product referenced by existing orders');
        notify('Product was archived instead of deleted to preserve order history.', 'info');
        return;
      }
      await deleteDoc(doc(db, 'products', productId));
      await refreshCatalog();
      await logActivity('Deleted product', 'product', productId, 'Deleted product from catalog');
      notify('Product deleted.', 'info');
    },
    [allOrders, isAdmin, logActivity, notify, refreshCatalog]
  );

  const adjustProductStock = useCallback(
    async (productId: string, newStock: number, reason = 'Manual inventory adjustment') => {
      if (!isAdmin && userRole !== 'inventory') throw new Error('Inventory permission required.');
      const prod = products.find((p) => p.id === productId);
      if (!prod) return;
      const clamped = Math.max(0, Math.floor(newStock));
      const delta = clamped - prod.stock;
      try {
        const prodRef = doc(db, 'products', productId);
        const snap = await getDoc(prodRef);
        if (!snap.exists()) {
          await setDoc(prodRef, {
            ...prod,
            stock: clamped,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(prodRef, { stock: clamped, updatedAt: serverTimestamp() });
        }

        const logId = safeId('inv');
        const logEntry = {
          id: logId,
          productId: prod.id,
          productName: prod.name,
          sku: prod.sku,
          previousStock: prod.stock,
          newStock: clamped,
          delta,
          reason,
          actorName: profile?.fullName || 'Staff',
          createdAt: serverTimestamp(),
        };
        await setDoc(doc(db, 'inventoryLogs', logId), logEntry);
        setInventoryLogs((prev) => [{ ...logEntry, createdAt: new Date() }, ...prev]);
        setProducts((prev) => prev.map((p) => (p.id === productId ? { ...p, stock: clamped } : p)));
        await logActivity('Adjusted stock', 'product', productId, `${prod.name}: ${prod.stock} → ${clamped} (${reason})`);
        notify(`Stock updated to ${clamped} units.`, 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `products/${productId}`);
      }
    },
    [isAdmin, logActivity, notify, products, profile?.fullName, userRole]
  );

  const uploadProductImage = useCallback(async (file: File): Promise<string> => {
    if (!file.type.startsWith('image/')) {
      throw new Error('Please choose a valid image file (PNG, JPG, WebP).');
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new Error('Image must be smaller than 5 MB.');
    }
    const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storageRef = ref(storage, `products/${safeId('img')}-${cleanName}`);
    await uploadBytes(storageRef, file, { contentType: file.type });
    return await getDownloadURL(storageRef);
  }, []);

  // Order workflow updates with status history + automatic notifications to staff & customer
  const updateOrderAdmin = useCallback(
    async (
      orderId: string,
      updates: {
        status?: OrderStatus;
        paymentStatus?: PaymentStatus;
        trackingNote?: string;
        estimatedDelivery?: string;
        assignedProcessorId?: string;
        assignedProcessorName?: string;
        assignedDeliveryId?: string;
        assignedDeliveryName?: string;
      }
    ) => {
      if (!isStaff) throw new Error('Staff access required.');
      const target = allOrders.find((o) => o.id === orderId);
      if (!target) return;

      const actorName = profile?.fullName || 'Staff';
      const nextStatus = updates.status || target.status;
      const history = [...(target.statusHistory || [])];
      if (updates.status && updates.status !== target.status) {
        history.push({
          status: updates.status,
          note: updates.trackingNote || `Status updated to ${updates.status}.`,
          actorName,
          timestamp: new Date().toISOString(),
        });
      }

      const payload: Record<string, unknown> = {
        ...stripUndefined(updates),
        statusHistory: history.slice(-30),
        updatedAt: serverTimestamp(),
      };

      try {
        await updateDoc(doc(db, 'orders', orderId), payload);

        // Automated notifications across roles
        if (updates.assignedProcessorId && updates.assignedProcessorId !== target.assignedProcessorId) {
          await createNotification({
            recipientId: updates.assignedProcessorId,
            recipientRole: 'order_processing',
            type: 'order_assigned',
            title: `Order Assigned: ${target.orderNumber}`,
            message: `Please confirm and prepare ${target.orderNumber} (${target.customerName}).`,
            linkPage: 'admin',
            linkRef: 'orders',
          });
        }

        if (updates.assignedDeliveryId && updates.assignedDeliveryId !== target.assignedDeliveryId) {
          await createNotification({
            recipientId: updates.assignedDeliveryId,
            recipientRole: 'delivery',
            type: 'delivery_assigned',
            title: `Delivery Assigned: ${target.orderNumber}`,
            message: `Deliver to ${target.shippingAddress}, ${target.shippingCity}.`,
            linkPage: 'admin',
            linkRef: 'deliveries',
          });
        }

        if (updates.status === 'Ready for Delivery' && target.assignedDeliveryId) {
          await createNotification({
            recipientId: target.assignedDeliveryId,
            recipientRole: 'delivery',
            type: 'ready_for_delivery',
            title: `Ready for Pickup: ${target.orderNumber}`,
            message: `Order preparation is complete. Ready for dispatch.`,
            linkPage: 'admin',
            linkRef: 'deliveries',
          });
        }

        if (updates.status && updates.status !== target.status) {
          await createNotification({
            recipientId: target.userId,
            recipientRole: 'customer',
            type: 'order_status',
            title: `Order ${target.orderNumber}: ${updates.status}`,
            message: updates.trackingNote || `Your order is now ${updates.status}.`,
            linkPage: 'track-order',
            linkRef: target.orderNumber,
          });
        }

        setAllOrders((prev) =>
          prev.map((o) =>
            o.id === orderId ? { ...o, ...updates, status: nextStatus, statusHistory: history } : o
          )
        );
        setUserOrders((prev) =>
          prev.map((o) =>
            o.id === orderId ? { ...o, ...updates, status: nextStatus, statusHistory: history } : o
          )
        );
        await logActivity(
          'Updated order',
          'order',
          orderId,
          `${target.orderNumber} → ${nextStatus}${updates.paymentStatus ? ` / ${updates.paymentStatus}` : ''}`
        );
        notify('Order updated and notifications sent.', 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
      }
    },
    [allOrders, createNotification, isStaff, logActivity, notify, profile?.fullName]
  );

  // Register Employee via secondary Firebase App (admin stays signed in!)
  const registerStaffEmployee = useCallback(
    async (input: {
      fullName: string;
      email: string;
      phone: string;
      role: StaffRole;
      departmentNote: string;
      tempPassword: string;
    }) => {
      if (!isAdmin) throw new Error('Admin access required.');
      const uid = await createEmployeeAuthAccount(input.email, input.tempPassword, input.fullName);
      const staffDoc: StaffMember = {
        uid,
        email: input.email.trim(),
        fullName: input.fullName.trim(),
        phone: input.phone.trim(),
        role: input.role,
        active: true,
        departmentNote: input.departmentNote.trim(),
      };
      const batch = writeBatch(db);
      batch.set(doc(db, 'staff', uid), {
        ...stripUndefined(staffDoc),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      if (input.role === 'admin' && auth.currentUser) {
        batch.set(doc(db, 'admins', uid), {
          uid,
          email: staffDoc.email,
          grantedAt: serverTimestamp(),
          grantedBy: auth.currentUser.uid,
        });
      }
      batch.set(doc(db, 'users', uid), {
        uid,
        email: staffDoc.email,
        fullName: staffDoc.fullName,
        phone: staffDoc.phone,
        photoURL: '',
        address: '',
        city: '',
        country: 'Somalia',
        postalCode: '',
        role: input.role,
        newsletterOptIn: false,
        notificationsOptIn: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      setStaffMembers((prev) => [{ ...staffDoc, createdAt: new Date() }, ...prev]);
      await logActivity('Registered employee', 'staff', uid, `${staffDoc.fullName} (${staffDoc.role})`);
      notify(`Employee ${staffDoc.fullName} registered as ${staffDoc.role}.`, 'success');
    },
    [isAdmin, logActivity, notify]
  );

  // Assign a staff role to an existing signed-in user (works with Google Sign-In immediately)
  const assignExistingUserAsStaff = useCallback(
    async (user: UserProfile, role: StaffRole, departmentNote: string) => {
      if (!isAdmin || !auth.currentUser) throw new Error('Admin access required.');
      const staffDoc: StaffMember = {
        uid: user.uid,
        email: user.email,
        fullName: user.fullName || user.email,
        phone: user.phone || '',
        role,
        active: true,
        departmentNote: departmentNote.trim(),
      };
      const batch = writeBatch(db);
      batch.set(doc(db, 'staff', user.uid), {
        ...stripUndefined(staffDoc),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'users', user.uid), {
        role,
        updatedAt: serverTimestamp(),
      });
      if (role === 'admin') {
        batch.set(doc(db, 'admins', user.uid), {
          uid: user.uid,
          email: user.email,
          grantedAt: serverTimestamp(),
          grantedBy: auth.currentUser.uid,
        });
      } else {
        batch.delete(doc(db, 'admins', user.uid));
      }
      await batch.commit();
      setStaffMembers((prev) => {
        const exists = prev.some((s) => s.uid === user.uid);
        return exists
          ? prev.map((s) => (s.uid === user.uid ? { ...staffDoc, updatedAt: new Date() } : s))
          : [{ ...staffDoc, createdAt: new Date() }, ...prev];
      });
      setAllCustomers((prev) =>
        prev.map((c) => (c.uid === user.uid ? { ...c, role } : c))
      );
      await logActivity('Assigned staff role', 'staff', user.uid, `${staffDoc.fullName} → ${role}`);
      notify(`${staffDoc.fullName} assigned role: ${role}.`, 'success');
    },
    [isAdmin, logActivity, notify]
  );

  const updateStaffMember = useCallback(
    async (
      uid: string,
      updates: Partial<Pick<StaffMember, 'fullName' | 'phone' | 'role' | 'active' | 'departmentNote'>>
    ) => {
      if (!isAdmin || !auth.currentUser) throw new Error('Admin access required.');
      const current = staffMembers.find((s) => s.uid === uid);
      if (!current) return;
      const merged: StaffMember = { ...current, ...updates };
      const batch = writeBatch(db);
      batch.update(doc(db, 'staff', uid), {
        ...stripUndefined(merged),
        updatedAt: serverTimestamp(),
      });
      if (updates.role === 'admin' && merged.active) {
        batch.set(doc(db, 'admins', uid), {
          uid,
          email: merged.email,
          grantedAt: serverTimestamp(),
          grantedBy: auth.currentUser.uid,
        });
      } else if (updates.role && updates.role !== 'admin') {
        batch.delete(doc(db, 'admins', uid));
      }
      await batch.commit();
      setStaffMembers((prev) => prev.map((s) => (s.uid === uid ? merged : s)));
      await logActivity('Updated employee', 'staff', uid, `${merged.fullName}: active=${merged.active}, role=${merged.role}`);
      notify(`Updated ${merged.fullName}.`, 'success');
    },
    [isAdmin, logActivity, notify, staffMembers]
  );

  const sendStaffPasswordReset = useCallback(
    async (email: string) => {
      await sendPasswordResetEmail(auth, email.trim());
      notify(`Password reset email sent to ${email}.`, 'success');
    },
    [notify]
  );

  const updateCustomerRole = useCallback(
    async (uid: string, makeAdmin: boolean) => {
      if (!isAdmin || !auth.currentUser) throw new Error('Admin access required.');
      const target = allCustomers.find((c) => c.uid === uid);
      if (!target) return;
      const batch = writeBatch(db);
      if (makeAdmin) {
        batch.set(doc(db, 'admins', uid), {
          uid,
          email: target.email,
          grantedAt: serverTimestamp(),
          grantedBy: auth.currentUser.uid,
        });
      } else {
        batch.delete(doc(db, 'admins', uid));
      }
      batch.update(doc(db, 'users', uid), {
        role: makeAdmin ? 'admin' : 'customer',
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      setAllCustomers((prev) =>
        prev.map((c) => (c.uid === uid ? { ...c, role: makeAdmin ? 'admin' : 'customer' } : c))
      );
      notify(makeAdmin ? `${target.fullName} granted admin access.` : `${target.fullName} set to customer.`, 'success');
    },
    [allCustomers, isAdmin, notify]
  );

  const saveStoreSettings = useCallback(
    async (settings: Omit<StoreSettings, 'updatedAt'>) => {
      if (!isAdmin) throw new Error('Admin access required.');
      await setDoc(doc(db, 'storeSettings', 'main'), {
        ...stripUndefined(settings),
        updatedAt: serverTimestamp(),
      });
      setStoreSettings(settings);
      await logActivity('Updated store settings', 'settings', 'main', 'Saved store configuration');
      notify('Store settings saved.', 'success');
    },
    [isAdmin, logActivity, notify]
  );

  const value: StoreContextValue = {
    route,
    navigate,
    goBack,
    notify,
    authReady,
    firebaseUser,
    profile,
    userRole,
    isAdmin,
    isStaff,
    defaultDashboardSectionForRole,
    loginWithEmail,
    registerWithEmail,
    loginWithGoogle,
    redirectAfterAuth,
    logout,
    requestPasswordReset,
    completePasswordReset,
    resendVerificationEmail,
    changeAccountPassword,
    updateUserProfile,
    categories,
    products,
    coupons,
    storeSettings,
    catalogIsSeeded,
    catalogVersion,
    catalogResetState,
    loadingCatalog,
    refreshCatalog,
    resetAndReplaceCatalog,
    compareIds,
    toggleCompare,
    clearCompare,
    recentlyViewedIds,
    trackProductView,
    cart,
    wishlist,
    cartDrawerOpen,
    setCartDrawerOpen,
    lastAddedItem,
    cartCount,
    cartSubtotal,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    toggleWishlist,
    isInWishlist,
    userOrders,
    allOrders,
    allCustomers,
    staffMembers,
    contactMessages,
    inventoryLogs,
    activityLogs,
    notifications,
    unreadNotificationsCount,
    loadingOrders,
    loadingAdminData,
    refreshUserOrders,
    refreshAdminData,
    refreshNotifications,
    markNotificationRead,
    markAllNotificationsRead,
    placeOrder,
    cancelOwnOrder,
    trackOrderByNumber,
    fetchProductReviews,
    submitProductReview,
    submitContactMessage,
    replyContactMessage,
    validateCoupon,
    saveCoupon,
    deleteCoupon,
    saveCategory,
    toggleCategoryActive,
    deleteCategory,
    saveProduct,
    toggleProductActive,
    deleteProduct,
    adjustProductStock,
    uploadProductImage,
    updateOrderAdmin,
    registerStaffEmployee,
    assignExistingUserAsStaff,
    updateStaffMember,
    sendStaffPasswordReset,
    updateCustomerRole,
    saveStoreSettings,
  };

  return (
    <StoreContext.Provider value={value}>
      {children}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </StoreContext.Provider>
  );
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
