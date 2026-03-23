/// <reference types="vite/client" />
import React, { useState, useEffect, useRef } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate, useLocation, useParams, Navigate } from 'react-router-dom';
import { motion, AnimatePresence, useScroll, useTransform } from 'motion/react';
import { 
  ShoppingBag, 
  Plus, 
  Trash2, 
  LogOut, 
  LogIn, 
  LayoutDashboard, 
  Store, 
  ChevronRight,
  Package,
  ArrowLeft,
  Loader2,
  Filter,
  Tag,
  DollarSign,
  SlidersHorizontal,
  ChevronUp,
  ChevronDown,
  CheckCircle2,
  AlertCircle,
  Mail,
  Sun,
  Moon,
  Instagram,
  Twitter,
  Facebook,
  MessageCircle,
  Upload,
  BarChart3,
  PieChart as PieChartIcon,
  TrendingUp,
  Camera,
  X,
  Pencil,
  Truck,
  MapPin
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell,
  AreaChart,
  Area
} from 'recharts';
import { 
  collection, 
  onSnapshot, 
  addDoc, 
  deleteDoc, 
  doc, 
  query, 
  orderBy, 
  updateDoc,
  setDoc,
  serverTimestamp,
  getDocFromServer,
  getDoc
} from 'firebase/firestore';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut, 
  onAuthStateChanged,
  User
} from 'firebase/auth';
import { db, auth } from './firebase';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import toast, { Toaster } from 'react-hot-toast';

// --- Utils ---
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

// --- Constants ---
const ADMIN_EMAIL = import.meta.env.VITE_ADMIN_EMAIL || 'ndirangudennis16@gmail.com';
const ADMIN_WHATSAPP = import.meta.env.VITE_ADMIN_WHATSAPP || '254700000000';

const DELIVERY_OPTIONS = [
  { destination: "Ruiru Area", rate: "FREE", service: "Local Boda / Pickup", timeline: "Same Day", minRate: 0, maxRate: 0 },
  { destination: "Thika Area", rate: "50", service: "Matatu Parcel", timeline: "Same Day", minRate: 50, maxRate: 50 },
  { destination: "Nairobi", rate: "100", service: "Matatu Parcel / Boda", timeline: "Same Day", minRate: 100, maxRate: 100 },
  { destination: "Muranga - Nyeri", rate: "200", service: "Matatu Parcel / G4S", timeline: "Next Day", minRate: 200, maxRate: 200 },
  { destination: "Nakuru / Naivasha onwards", rate: "350", service: "Fargo Courier / G4S", timeline: "Next Day", minRate: 350, maxRate: 350 },
  { destination: "Mombasa / Eldoret / Kisumu", rate: "500", service: "Wells Fargo / G4S / EMS", timeline: "24 - 48 Hours", minRate: 500, maxRate: 500 },
];

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("ErrorBoundary caught an error", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      let errorMessage = "Something went wrong.";
      try {
        const parsedError = JSON.parse(this.state.error?.message || "");
        if (parsedError.error) {
          errorMessage = `Firestore Error: ${parsedError.error} (${parsedError.operationType} on ${parsedError.path})`;
        }
      } catch (e) {
        errorMessage = this.state.error?.message || errorMessage;
      }

      return (
        <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-8">
          <div className="max-w-md w-full bg-zinc-900 border border-white/10 p-8 rounded-3xl text-center space-y-6">
            <div className="w-16 h-16 bg-red-500/10 text-red-500 rounded-full flex items-center justify-center mx-auto">
              <AlertCircle size={32} />
            </div>
            <h2 className="serif text-2xl font-bold text-zinc-100">Application Error</h2>
            <p className="text-zinc-400 text-sm leading-relaxed">{errorMessage}</p>
            <button 
              onClick={() => window.location.reload()}
              className="w-full py-4 bg-primary text-white rounded-xl text-[10px] uppercase tracking-widest font-bold hover:opacity-90 transition-all"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

// --- Types ---
interface Product {
  id: string;
  name: string;
  description?: string;
  price: number;
  originalPrice?: number;
  imageUrl: string; // We'll use the first image from the array for compatibility
  images: string[];
  category: string;
  subcategory?: string;
  size: string;
  color: string;
  condition: string;
  stockQuantity: number;
  inStock: boolean;
  createdAt: any;
}

interface CartItem extends Product {
  quantity: number;
}

interface Message {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'resolved' | 'unresolved';
  createdAt: any;
}

interface Order {
  id: string;
  items: {
    id: string;
    name: string;
    price: number;
    quantity: number;
    size: string;
  }[];
  customer: {
    name: string;
    email: string;
    phone: string;
    address: string;
    city: string;
    destination: string;
    shippingMethod: 'delivery' | 'pickup';
    uid: string | null;
    isGuest: boolean;
  };
  total: number;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  createdAt: any;
}

// --- Components ---

const ParallaxImage = ({ src, alt, className }: { src: string; alt: string; className?: string }) => {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"]
  });
  const y = useTransform(scrollYProgress, [0, 1], ["-15%", "15%"]);

  return (
    <div ref={ref} className={cn("overflow-hidden relative", className)}>
      <motion.img
        src={src}
        alt={alt}
        style={{ y, scale: 1.3 }}
        className="w-full h-full object-cover will-change-transform"
        referrerPolicy="no-referrer"
        loading="lazy"
      />
    </div>
  );
};

const ZoomableImage = ({ 
  src, 
  alt, 
  className, 
  zoomScale = 1.5,
  onClick
}: { 
  src: string; 
  alt: string; 
  className?: string;
  zoomScale?: number;
  onClick?: () => void;
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const [position, setPosition] = useState({ x: 50, y: 50 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - left) / width) * 100;
    const y = ((e.clientY - top) / height) * 100;
    setPosition({ x, y });
  };

  return (
    <div 
      className={cn("relative overflow-hidden cursor-zoom-in group", className)}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onMouseMove={handleMouseMove}
      onClick={onClick}
    >
      <motion.img
        src={src}
        alt={alt}
        animate={{
          scale: isHovered ? zoomScale : 1,
          x: isHovered ? `${(50 - position.x) * (zoomScale - 1)}%` : '0%',
          y: isHovered ? `${(50 - position.y) * (zoomScale - 1)}%` : '0%',
        }}
        transition={{ type: 'spring', stiffness: 150, damping: 25, mass: 0.5 }}
        className="w-full h-full object-cover will-change-transform"
        referrerPolicy="no-referrer"
        loading="lazy"
      />
      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors pointer-events-none" />
    </div>
  );
};

const ImageModal = ({ src, alt, onClose }: { src: string; alt: string; onClose: () => void }) => {
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 p-4 md:p-20"
      onClick={onClose}
    >
      <button 
        onClick={onClose}
        className="absolute top-8 right-8 text-white/50 hover:text-white transition-colors p-2"
      >
        <X size={32} />
      </button>
      <motion.img 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        src={src} 
        alt={alt} 
        className="max-w-full max-h-full object-contain shadow-2xl rounded-lg"
        referrerPolicy="no-referrer"
        onClick={(e) => e.stopPropagation()}
      />
    </motion.div>
  );
};

const Marquee = ({ products }: { products: Product[] }) => {
  if (products.length === 0) return null;
  
  // Create two distinct sets for dual rows
  const row1 = [...products, ...products, ...products].slice(0, 15);
  const row2 = [...products, ...products, ...products].reverse().slice(0, 15);

  return (
    <div className="relative w-full overflow-hidden bg-premium-black py-24 border-y border-premium-gold/20 mb-24 space-y-16">
      {/* Row 1: Leftward, Slower */}
      <div className="flex animate-marquee-slow whitespace-nowrap">
        {row1.map((product, idx) => (
          <div key={`r1-${product.id}-${idx}`} className="inline-block px-4">
            <div className="w-56 h-72 md:w-72 md:h-96 bg-premium-black overflow-hidden relative group">
              <img 
                src={product.imageUrl} 
                alt="" 
                className="w-full h-full object-cover opacity-50 group-hover:opacity-100 transition-all duration-1000 group-hover:scale-110 grayscale group-hover:grayscale-0"
                referrerPolicy="no-referrer"
                loading="lazy"
              />
              <div className="absolute inset-0 border border-white/5 group-hover:border-premium-gold/30 transition-colors duration-700" />
              <div className="absolute bottom-4 left-4 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                <span className="text-[8px] uppercase tracking-[0.3em] text-white/50">{product.name}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
      
      {/* Row 2: Rightward, Faster */}
      <div className="flex animate-marquee-reverse whitespace-nowrap">
        {row2.map((product, idx) => (
          <div key={`r2-${product.id}-${idx}`} className="inline-block px-4">
            <div className="w-64 h-48 md:w-96 md:h-64 bg-premium-black overflow-hidden relative group">
              <img 
                src={product.imageUrl} 
                alt="" 
                className="w-full h-full object-cover opacity-30 group-hover:opacity-100 transition-all duration-1000 group-hover:scale-105 grayscale group-hover:grayscale-0"
                referrerPolicy="no-referrer"
                loading="lazy"
              />
              <div className="absolute inset-0 border border-white/5 group-hover:border-premium-gold/30 transition-colors duration-700" />
            </div>
          </div>
        ))}
      </div>

      <div className="absolute inset-0 pointer-events-none flex items-center justify-center overflow-hidden z-10">
        <motion.span 
          initial={{ opacity: 0, scale: 0.9 }}
          whileInView={{ opacity: 1, scale: 1 }}
          transition={{ duration: 2.5, ease: "easeOut" }}
          className="serif italic text-[10vw] text-white/[0.04] select-none whitespace-nowrap mix-blend-overlay"
        >
          Timeless Treasures • Timeless Treasures
        </motion.span>
      </div>
    </div>
  );
};

const Navbar = ({ 
  user, 
  isAdmin, 
  cartCount, 
  theme, 
  toggleTheme,
  setIsAdminPanelOpen
}: { 
  user: User | null; 
  isAdmin: boolean; 
  cartCount: number; 
  theme: 'light' | 'dark'; 
  toggleTheme: () => void;
  setIsAdminPanelOpen: (open: boolean) => void;
}) => {
  const [isAnimating, setIsAnimating] = useState(false);
  const prevCartCount = useRef(cartCount);

  useEffect(() => {
    if (cartCount > prevCartCount.current) {
      setIsAnimating(true);
      const timer = setTimeout(() => setIsAnimating(false), 500);
      return () => clearTimeout(timer);
    }
    prevCartCount.current = cartCount;
  }, [cartCount]);

  return (
    <nav className="sticky top-0 z-50 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-md border-b border-zinc-200 dark:border-white/5 px-4 md:px-8 py-4 transition-colors duration-300">
      <div className="max-w-7xl mx-auto flex justify-between items-center">
        <Link to="/" className="flex items-center gap-2 group">
          <span className="cursive text-3xl text-primary leading-none">Biggies</span>
          <span className="serif text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100 hidden sm:inline">Thrift Store</span>
        </Link>
        
        <div className="flex items-center gap-4 md:gap-8">
          <Link to="/about" className="text-[10px] md:text-xs uppercase tracking-[0.2em] font-bold hover:text-primary transition-colors text-zinc-500 dark:text-zinc-400">About</Link>
          <Link to="/contact" className="text-[10px] md:text-xs uppercase tracking-[0.2em] font-bold hover:text-primary transition-colors text-zinc-500 dark:text-zinc-400">Contact</Link>
          
          <div className="flex items-center gap-4 pl-4 border-l border-zinc-200 dark:border-white/10">
            <button 
              onClick={toggleTheme}
              className="p-2 hover:bg-zinc-100 dark:hover:bg-white/5 rounded-full transition-colors text-zinc-500 dark:text-zinc-400"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
            </button>

            <Link to="/cart" className="relative p-2 hover:text-primary transition-colors text-zinc-500 dark:text-zinc-400">
              <motion.div
                animate={isAnimating ? { scale: [1, 1.3, 1], rotate: [0, -10, 10, 0] } : {}}
                transition={{ duration: 0.4 }}
              >
                <ShoppingBag size={20} strokeWidth={2} />
              </motion.div>
              {cartCount > 0 && (
                <motion.span 
                  key={cartCount}
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="absolute -top-1 -right-1 bg-secondary text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center border-2 border-white dark:border-zinc-950 shadow-sm"
                >
                  {cartCount}
                </motion.span>
              )}
            </Link>
          </div>

          {user ? (
            <div className="flex items-center gap-4">
              <img src={user.photoURL || ''} alt="" className="w-8 h-8 rounded-full border border-zinc-200 dark:border-white/10" loading="lazy" />
              <button 
                onClick={() => signOut(auth)}
                className="hidden md:flex text-[10px] uppercase tracking-[0.2em] font-bold text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors items-center gap-2"
              >
                <LogOut size={14} />
              </button>
            </div>
          ) : (
            <button 
              onClick={() => signInWithPopup(auth, new GoogleAuthProvider())}
              className="px-4 py-2 bg-primary text-white rounded-lg text-[10px] uppercase tracking-[0.2em] font-bold hover:opacity-90 transition-all"
            >
              Login
            </button>
          )}
        </div>
      </div>
    </nav>
  );
};

const ProductCard = ({ product, index, addToCart }: { product: Product; index: number; addToCart: (p: Product) => void; key?: any }) => {
  return (
    <motion.div 
      layout
      initial={{ opacity: 0, y: 50 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-100px" }}
      whileHover={{ y: -10 }}
      transition={{ 
        duration: 0.8, 
        delay: (index % 3) * 0.1,
        ease: [0.215, 0.61, 0.355, 1]
      }}
      className="vintage-card group"
    >
      <div className="relative aspect-[3/4] overflow-hidden">
        <Link to={`/product/${product.id}`} className="block h-full">
          <ZoomableImage 
            src={product.imageUrl} 
            alt={product.name} 
            className="w-full h-full"
            zoomScale={1.2}
          />
          {!product.inStock && (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-30">
              <span className="serif font-bold text-white text-3xl tracking-[0.2em] border-4 border-white px-6 py-2 rotate-[-15deg]">SOLDOUT</span>
            </div>
          )}
          <div className="absolute top-4 left-4 z-20 flex flex-col gap-2">
            <span className="px-3 py-1 bg-primary text-white text-[10px] uppercase tracking-widest font-bold rounded-md shadow-lg">
              {product.category}
            </span>
            {product.subcategory && (
              <span className="px-3 py-1 bg-accent text-text-dark text-[10px] uppercase tracking-widest font-bold rounded-md shadow-lg">
                {product.subcategory}
              </span>
            )}
            {product.originalPrice && product.originalPrice > product.price && (
              <span className="px-3 py-1 bg-red-500 text-white text-[10px] uppercase tracking-widest font-bold rounded-md shadow-lg">
                Sale
              </span>
            )}
            {product.createdAt?.toDate() > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) && (
              <span className="px-3 py-1 bg-emerald-500 text-white text-[10px] uppercase tracking-widest font-bold rounded-md shadow-lg">
                New
              </span>
            )}
          </div>
        </Link>
        
        {product.inStock && (
          <motion.button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              addToCart(product);
            }}
            initial={{ opacity: 0, y: 20 }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="absolute bottom-4 left-4 right-4 z-40 bg-zinc-800/90 backdrop-blur-md text-zinc-100 py-3 rounded-xl text-[10px] uppercase tracking-[0.2em] font-bold opacity-0 group-hover:opacity-100 transition-all duration-300 shadow-xl flex items-center justify-center gap-2 border border-white/10"
          >
            <Plus size={14} /> Quick Add
          </motion.button>
        )}
      </div>
      <Link to={`/product/${product.id}`} className="block p-6 text-center">
        <h3 className="serif text-xl font-bold mb-1 text-zinc-900 dark:text-zinc-100 group-hover:text-primary transition-colors">{product.name}</h3>
        <div className="flex items-center justify-center gap-3 mb-3">
          <span className="text-lg font-bold text-primary">KSh {product.price.toLocaleString()}</span>
          {product.originalPrice && (
            <span className="text-sm text-zinc-400 dark:text-zinc-500 line-through">KSh {product.originalPrice.toLocaleString()}</span>
          )}
        </div>
        <p className="text-[10px] uppercase tracking-[0.2em] text-zinc-500 dark:text-zinc-500 font-bold">{product.condition} Condition • Size {product.size}</p>
      </Link>
    </motion.div>
  );
};



const ProductDetail = ({ addToCart }: { addToCart: (p: Product) => void }) => {
  const { id } = useParams();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!id) return;
    const docRef = doc(db, 'products', id);
    const unsubscribe = onSnapshot(docRef, (docSnap) => {
      if (docSnap.exists()) {
        setProduct({ id: docSnap.id, ...docSnap.data() } as Product);
      }
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `products/${id}`);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [id]);

  if (loading) return (
    <div className="h-96 flex items-center justify-center">
      <Loader2 className="animate-spin text-primary" size={48} />
    </div>
  );

  if (!product) return (
    <div className="h-96 flex flex-col items-center justify-center gap-6">
      <h2 className="serif text-4xl font-bold">Piece not found</h2>
      <button onClick={() => navigate('/')} className="flex items-center gap-2 text-primary font-bold uppercase tracking-widest text-xs">
        <ArrowLeft size={16} /> Back to Collection
      </button>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-8 py-20">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-zinc-500 dark:text-zinc-500 hover:text-primary transition-colors font-bold uppercase tracking-widest text-[10px] mb-12">
        <ArrowLeft size={16} /> Back
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-20">
        <div className="space-y-6">
          <div className="aspect-[3/4] rounded-2xl overflow-hidden shadow-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-white/5">
            <AnimatePresence mode="wait">
              <ZoomableImage 
                key={activeImage}
                src={product.images[activeImage] || product.imageUrl} 
                alt={product.name} 
                className="w-full h-full"
                onClick={() => setIsModalOpen(true)}
              />
            </AnimatePresence>
          </div>
          <AnimatePresence>
            {isModalOpen && (
              <ImageModal 
                src={product.images[activeImage] || product.imageUrl} 
                alt={product.name} 
                onClose={() => setIsModalOpen(false)} 
              />
            )}
          </AnimatePresence>
          {product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-4">
              {product.images.map((img, idx) => (
                <button 
                  key={idx}
                  onClick={() => setActiveImage(idx)}
                  className={cn(
                    "aspect-square rounded-xl overflow-hidden border-2 transition-all",
                    activeImage === idx ? "border-primary shadow-lg scale-105" : "border-transparent opacity-60 hover:opacity-100"
                  )}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" loading="lazy" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-10">
          <div>
            <div className="flex items-center gap-4 mb-6">
              <span className="px-4 py-1 bg-primary/20 text-primary text-[10px] uppercase tracking-widest font-bold rounded-full">
                {product.category}
              </span>
              <span className="px-4 py-1 bg-accent/20 text-accent text-[10px] uppercase tracking-widest font-bold rounded-full">
                {product.condition} Condition
              </span>
            </div>
            <h1 className="serif text-6xl font-bold mb-4 text-zinc-900 dark:text-zinc-100">{product.name}</h1>
            <div className="flex items-center gap-4">
              <span className="text-4xl font-bold text-primary">KSh {product.price.toLocaleString()}</span>
              {product.originalPrice && (
                <span className="text-xl text-zinc-400 dark:text-zinc-700 line-through">KSh {product.originalPrice.toLocaleString()}</span>
              )}
            </div>
          </div>

          <div className="space-y-6 py-10 border-y border-zinc-200 dark:border-white/5">
            <div className="grid grid-cols-2 gap-8">
              <div className="space-y-1">
                <span className="text-[10px] uppercase tracking-widest font-bold text-zinc-500 dark:text-zinc-500">Size</span>
                <p className="serif text-xl font-bold text-zinc-900 dark:text-zinc-100">{product.size}</p>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] uppercase tracking-widest font-bold text-zinc-500 dark:text-zinc-500">Color</span>
                <p className="serif text-xl font-bold text-zinc-900 dark:text-zinc-100">{product.color}</p>
              </div>
            </div>
            <div className="space-y-2">
              <span className="text-[10px] uppercase tracking-widest font-bold text-zinc-500 dark:text-zinc-500">Description</span>
              <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed">{product.description || "No description provided for this unique piece."}</p>
            </div>
          </div>

          <div className="space-y-6">
            {!product.inStock ? (
              <div className="w-full py-6 bg-zinc-100 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-500 rounded-2xl text-center serif font-bold text-2xl tracking-widest border border-zinc-200 dark:border-white/5">
                SOLD OUT
              </div>
            ) : (
              <button 
                onClick={() => addToCart(product)}
                className="w-full py-6 bg-zinc-900 dark:bg-primary text-white rounded-2xl text-xs uppercase tracking-[0.4em] font-bold hover:opacity-90 transition-all shadow-xl flex items-center justify-center gap-4 group"
              >
                <ShoppingBag size={20} className="group-hover:scale-110 transition-transform" />
                Add to Vault
              </button>
            )}
            <p className="text-center text-[10px] uppercase tracking-widest font-bold text-zinc-500 dark:text-zinc-500">
              Free shipping on orders over KSh 20,000 • Sustainable Packaging
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

const Cart = ({ 
  cart, 
  removeFromCart, 
  updateQuantity 
}: { 
  cart: CartItem[]; 
  removeFromCart: (id: string) => void;
  updateQuantity: (id: string, q: number) => void;
}) => {
  const navigate = useNavigate();
  const [selectedDestination, setSelectedDestination] = useState(DELIVERY_OPTIONS[1].destination);
  const total = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);
  
  const currentDelivery = DELIVERY_OPTIONS.find(d => d.destination === selectedDestination) || DELIVERY_OPTIONS[1];
  const shippingCost = total > 20000 ? 0 : currentDelivery.minRate;

  if (cart.length === 0) return (
    <div className="max-w-7xl mx-auto px-8 py-40 text-center">
      <div className="w-24 h-24 bg-white dark:bg-zinc-900 rounded-full flex items-center justify-center mx-auto mb-8 text-zinc-300 dark:text-zinc-700 border border-zinc-200 dark:border-white/5">
        <ShoppingBag size={48} />
      </div>
      <h2 className="serif text-4xl font-bold mb-4 text-zinc-900 dark:text-zinc-100">Your vault is empty</h2>
      <p className="text-zinc-500 dark:text-zinc-500 mb-12 serif italic text-xl">Discover unique pieces to fill it up.</p>
      <button 
        onClick={() => navigate('/')}
        className="px-12 py-5 bg-zinc-950 dark:bg-primary text-white rounded-2xl text-xs uppercase tracking-[0.3em] font-bold hover:opacity-90 hover:scale-105 transition-all shadow-2xl flex items-center gap-3 mx-auto"
      >
        <Store size={16} />
        Explore Collection
      </button>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-8 py-20">
      <h1 className="serif text-6xl font-bold mb-16 text-zinc-900 dark:text-zinc-100">Your <span className="text-primary italic">Vault</span></h1>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-20">
        <div className="lg:col-span-2 space-y-8">
          {cart.map((item) => (
            <motion.div 
              layout
              key={item.id}
              className="flex gap-8 bg-white dark:bg-zinc-900 p-6 rounded-2xl shadow-lg border border-zinc-200 dark:border-white/5 group"
            >
              <div className="w-32 h-40 rounded-xl overflow-hidden flex-shrink-0 border border-zinc-200 dark:border-white/5">
                <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" loading="lazy" />
              </div>
              <div className="flex-grow flex flex-col justify-between py-2">
                <div>
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="serif text-2xl font-bold text-zinc-900 dark:text-zinc-100 group-hover:text-primary transition-colors">{item.name}</h3>
                    <button 
                      onClick={() => removeFromCart(item.id)}
                      className="text-zinc-400 hover:text-red-500 transition-colors"
                    >
                      <Trash2 size={20} />
                    </button>
                  </div>
                  <p className="text-[10px] uppercase tracking-widest font-bold text-zinc-500 mb-4">{item.category} • Size {item.size}</p>
                </div>
                
                <div className="flex justify-between items-end">
                  <div className="flex items-center gap-4 bg-zinc-50 dark:bg-zinc-950 rounded-lg p-1 border border-zinc-200 dark:border-white/5">
                    <button 
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                      className="w-8 h-8 flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-md transition-all text-zinc-400"
                    >
                      -
                    </button>
                    <span className="w-8 text-center font-bold text-sm text-zinc-900 dark:text-zinc-100">{item.quantity}</span>
                    <button 
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      className="w-8 h-8 flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-md transition-all text-zinc-400"
                    >
                      +
                    </button>
                  </div>
                  <span className="text-2xl font-bold text-primary">KSh {(item.price * item.quantity).toLocaleString()}</span>
                </div>
              </div>
            </motion.div>
          ))}

          <div className="bg-white dark:bg-zinc-900 p-8 rounded-2xl border border-zinc-200 dark:border-white/5 space-y-6">
            <div className="flex items-center gap-3">
              <Package className="text-primary" size={20} />
              <h3 className="serif text-2xl font-bold text-zinc-900 dark:text-zinc-100">Delivery Information</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-4">
                <label className="text-[10px] uppercase tracking-widest font-bold text-zinc-500">Select Destination</label>
                <select 
                  value={selectedDestination}
                  onChange={(e) => setSelectedDestination(e.target.value)}
                  className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-white/5 rounded-xl px-4 py-3 text-zinc-900 dark:text-zinc-100 text-sm focus:border-primary outline-none transition-colors appearance-none"
                >
                  {DELIVERY_OPTIONS.map(option => (
                    <option key={option.destination} value={option.destination}>{option.destination}</option>
                  ))}
                </select>
              </div>
              <div className="bg-zinc-50 dark:bg-zinc-950 p-6 rounded-xl border border-zinc-200 dark:border-white/5 space-y-2">
                <p className="text-[10px] uppercase tracking-widest font-bold text-zinc-500">Estimated Timeline</p>
                <p className="text-zinc-900 dark:text-zinc-100 font-bold">{currentDelivery.timeline}</p>
                <p className="text-[10px] uppercase tracking-widest font-bold text-zinc-500 mt-4">Service Provider</p>
                <p className="text-zinc-900 dark:text-zinc-100 text-sm">{currentDelivery.service}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-8">
          <div className="bg-white dark:bg-zinc-900 p-10 rounded-2xl shadow-xl border border-zinc-200 dark:border-white/5 space-y-8">
            <h3 className="serif text-2xl font-bold text-zinc-900 dark:text-zinc-100">Summary</h3>
            <div className="space-y-4">
              <div className="flex justify-between text-sm">
                <span className="text-zinc-500 uppercase tracking-widest font-bold">Subtotal</span>
                <span className="font-bold text-zinc-900 dark:text-zinc-100">KSh {total.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-zinc-500 uppercase tracking-widest font-bold">Shipping ({selectedDestination})</span>
                <span className={cn("font-bold", shippingCost === 0 ? "text-success" : "text-zinc-900 dark:text-zinc-100")}>
                  {shippingCost === 0 ? 'FREE' : `KSh ${shippingCost.toLocaleString()}`}
                </span>
              </div>
              <div className="pt-4 border-t border-zinc-200 dark:border-white/5 flex justify-between">
                <span className="serif text-xl font-bold text-zinc-900 dark:text-zinc-100">Total</span>
                <span className="serif text-3xl font-bold text-primary">KSh {(total + shippingCost).toLocaleString()}</span>
              </div>
            </div>
            <button 
              onClick={() => navigate('/checkout')}
              className="w-full py-6 bg-zinc-950 dark:bg-primary text-white rounded-2xl text-[10px] uppercase tracking-[0.4em] font-bold hover:opacity-90 hover:shadow-2xl hover:shadow-primary/20 hover:-translate-y-1 active:scale-95 transition-all shadow-xl flex items-center justify-center gap-4 group overflow-hidden relative"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:animate-[shimmer_2s_infinite] transition-transform" />
              <span className="relative z-10">Secure Checkout</span>
              <ChevronRight size={18} className="relative z-10 group-hover:translate-x-2 transition-transform" />
            </button>
          </div>
          
          <div className="bg-accent/10 p-8 rounded-2xl border border-accent/20 flex items-start gap-4">
            <div className="w-10 h-10 bg-accent/20 rounded-full flex items-center justify-center text-accent flex-shrink-0">
              <CheckCircle2 size={20} />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-widest font-bold text-accent mb-2">Sustainable Choice</p>
              <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">By shopping vintage, you've saved approximately <span className="font-bold">2.4kg</span> of CO2 emissions with this order.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const Checkout = ({ 
  cart, 
  user, 
  clearCart 
}: { 
  cart: CartItem[]; 
  user: User | null;
  clearCart: () => void;
}) => {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    email: user?.email || '',
    name: user?.displayName || '',
    phone: '',
    address: '',
    city: '',
    destination: DELIVERY_OPTIONS[2].destination,
    shippingMethod: 'delivery' as 'delivery' | 'pickup'
  });

  const total = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);
  const currentDelivery = DELIVERY_OPTIONS.find(d => d.destination === formData.destination) || DELIVERY_OPTIONS[1];
  const shippingCost = formData.shippingMethod === 'pickup' ? 0 : (total > 20000 ? 0 : currentDelivery.minRate);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Create order in Firestore
      const orderData = {
        items: cart.map(item => ({
          id: item.id,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          size: item.size
        })),
        customer: {
          ...formData,
          uid: user?.uid || null,
          isGuest: !user
        },
        total: total + shippingCost,
        status: 'pending',
        createdAt: serverTimestamp()
      };

      await addDoc(collection(db, 'orders'), orderData);

      // Generate WhatsApp message
      const itemsList = cart.map(item => `• ${item.name} (Size ${item.size}) x${item.quantity} - KSh ${item.price.toLocaleString()}`).join('\n');
      const shippingInfo = formData.shippingMethod === 'pickup' 
        ? 'Pickup: Ruiru Bypass' 
        : `Delivery to: ${formData.city}, ${formData.destination}\nAddress: ${formData.address}`;
      
      const message = `*NEW ORDER FROM BIGGIES THRIFT*\n\n` +
        `*Customer:* ${formData.name}\n` +
        `*Phone:* ${formData.phone}\n\n` +
        `*Items:*\n${itemsList}\n\n` +
        `*Shipping:* ${shippingInfo}\n` +
        `*Total:* KSh ${(total + shippingCost).toLocaleString()}\n\n` +
        `I would like to buy the above products. Please confirm my order.`;

      const encodedMessage = encodeURIComponent(message);
      const whatsappUrl = `https://wa.me/${ADMIN_WHATSAPP}?text=${encodedMessage}`;

      toast.success('Order placed! Redirecting to WhatsApp...', {
        icon: '🎉',
        style: {
          borderRadius: '16px',
          background: '#18181b',
          color: '#fff',
          border: '1px solid rgba(255,255,255,0.1)'
        }
      });

      clearCart();
      
      // Redirect to WhatsApp after a short delay
      setTimeout(() => {
        window.open(whatsappUrl, '_blank');
        navigate('/');
      }, 2000);
    } catch (error) {
      console.error('Checkout error:', error);
      toast.error('Failed to place order. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return <Navigate to="/cart" replace />;
  }

  return (
    <div className="max-w-7xl mx-auto px-8 py-20">
      <h1 className="serif text-6xl font-bold mb-16 text-zinc-900 dark:text-zinc-100">Secure <span className="text-primary italic">Checkout</span></h1>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-20">
        <div className="space-y-12">
          <div className="bg-white dark:bg-zinc-900 p-10 rounded-3xl shadow-xl border border-zinc-200 dark:border-white/5 space-y-8">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                <Package size={20} />
              </div>
              <h3 className="serif text-2xl font-bold text-zinc-900 dark:text-zinc-100">Shipping Details</h3>
            </div>

            <div className="grid grid-cols-2 gap-4 p-1 bg-zinc-50 dark:bg-zinc-950 rounded-2xl border border-zinc-200 dark:border-white/5">
              <button
                type="button"
                onClick={() => setFormData({ ...formData, shippingMethod: 'delivery' })}
                className={cn(
                  "flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-bold uppercase tracking-widest transition-all",
                  formData.shippingMethod === 'delivery' 
                    ? "bg-white dark:bg-zinc-900 text-primary shadow-sm border border-zinc-200 dark:border-white/10" 
                    : "text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300"
                )}
              >
                <Truck size={16} />
                Delivery
              </button>
              <button
                type="button"
                onClick={() => setFormData({ ...formData, shippingMethod: 'pickup' })}
                className={cn(
                  "flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-bold uppercase tracking-widest transition-all",
                  formData.shippingMethod === 'pickup' 
                    ? "bg-white dark:bg-zinc-900 text-primary shadow-sm border border-zinc-200 dark:border-white/10" 
                    : "text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300"
                )}
              >
                <MapPin size={16} />
                Pickup
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest font-bold text-zinc-500">Full Name</label>
                  <input 
                    required
                    type="text" 
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-white/5 rounded-xl px-4 py-3 text-zinc-900 dark:text-zinc-100 text-sm focus:border-primary outline-none transition-colors"
                    placeholder="John Doe"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest font-bold text-zinc-500">Email Address</label>
                  <input 
                    required
                    type="email" 
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                    className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-white/5 rounded-xl px-4 py-3 text-zinc-900 dark:text-zinc-100 text-sm focus:border-primary outline-none transition-colors"
                    placeholder="john@example.com"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-widest font-bold text-zinc-500">Phone Number</label>
                  <input 
                    required
                    type="tel" 
                    value={formData.phone}
                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                    className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-white/5 rounded-xl px-4 py-3 text-zinc-900 dark:text-zinc-100 text-sm focus:border-primary outline-none transition-colors"
                    placeholder="0712 345 678"
                  />
                </div>
                {formData.shippingMethod === 'delivery' && (
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest font-bold text-zinc-500">Destination</label>
                    <select 
                      value={formData.destination}
                      onChange={(e) => setFormData({...formData, destination: e.target.value})}
                      className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-white/5 rounded-xl px-4 py-3 text-zinc-900 dark:text-zinc-100 text-sm focus:border-primary outline-none transition-colors appearance-none"
                    >
                      {DELIVERY_OPTIONS.map(option => (
                        <option key={option.destination} value={option.destination}>{option.destination}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {formData.shippingMethod === 'delivery' ? (
                <>
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest font-bold text-zinc-500">Shipping Address</label>
                    <textarea 
                      required
                      rows={3}
                      value={formData.address}
                      onChange={(e) => setFormData({...formData, address: e.target.value})}
                      className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-white/5 rounded-xl px-4 py-3 text-zinc-900 dark:text-zinc-100 text-sm focus:border-primary outline-none transition-colors resize-none"
                      placeholder="Street, Apartment, Suite, etc."
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] uppercase tracking-widest font-bold text-zinc-500">City / Town</label>
                    <input 
                      required
                      type="text" 
                      value={formData.city}
                      onChange={(e) => setFormData({...formData, city: e.target.value})}
                      className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-white/5 rounded-xl px-4 py-3 text-zinc-900 dark:text-zinc-100 text-sm focus:border-primary outline-none transition-colors"
                      placeholder="Nairobi"
                    />
                  </div>
                </>
              ) : (
                <div className="bg-primary/5 p-6 rounded-2xl border border-primary/10 space-y-3">
                  <div className="flex items-center gap-2 text-primary">
                    <MapPin size={18} />
                    <span className="text-xs font-bold uppercase tracking-widest">Pickup Location</span>
                  </div>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    Our pickup point is located at <span className="font-bold text-zinc-900 dark:text-zinc-100">Ruiru Bypass, Near Shell Petrol Station</span>. 
                    We will contact you via phone once your order is ready for collection.
                  </p>
                </div>
              )}

              <button 
                disabled={isSubmitting}
                type="submit"
                className="w-full py-6 bg-zinc-950 dark:bg-primary text-white rounded-2xl text-[10px] uppercase tracking-[0.4em] font-bold hover:opacity-90 transition-all shadow-xl flex items-center justify-center gap-4 disabled:opacity-50"
              >
                {isSubmitting ? <Loader2 className="animate-spin" size={20} /> : <CheckCircle2 size={20} />}
                Complete Purchase
              </button>
            </form>
          </div>
        </div>

        <div className="space-y-8">
          <div className="bg-white dark:bg-zinc-900 p-10 rounded-3xl shadow-xl border border-zinc-200 dark:border-white/5 space-y-8">
            <h3 className="serif text-2xl font-bold text-zinc-900 dark:text-zinc-100">Order Summary</h3>
            <div className="space-y-6 max-h-[400px] overflow-y-auto custom-scrollbar pr-4">
              {cart.map((item) => (
                <div key={item.id} className="flex gap-4 items-center">
                  <div className="w-16 h-20 rounded-lg overflow-hidden border border-zinc-200 dark:border-white/5 flex-shrink-0">
                    <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-grow">
                    <p className="font-bold text-zinc-900 dark:text-zinc-100 text-sm">{item.name}</p>
                    <p className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold">Qty: {item.quantity} • Size: {item.size}</p>
                  </div>
                  <p className="font-bold text-primary text-sm">KSh {(item.price * item.quantity).toLocaleString()}</p>
                </div>
              ))}
            </div>

            <div className="pt-8 border-t border-zinc-200 dark:border-white/5 space-y-4">
              <div className="flex justify-between text-sm">
                <span className="text-zinc-500 uppercase tracking-widest font-bold">Subtotal</span>
                <span className="font-bold text-zinc-900 dark:text-zinc-100">KSh {total.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-zinc-500 uppercase tracking-widest font-bold">Shipping</span>
                <span className={cn("font-bold", shippingCost === 0 ? "text-success" : "text-zinc-900 dark:text-zinc-100")}>
                  {shippingCost === 0 ? 'FREE' : `KSh ${shippingCost.toLocaleString()}`}
                </span>
              </div>
              <div className="pt-4 border-t border-zinc-200 dark:border-white/5 flex justify-between">
                <span className="serif text-xl font-bold text-zinc-900 dark:text-zinc-100">Total</span>
                <span className="serif text-3xl font-bold text-primary">KSh {(total + shippingCost).toLocaleString()}</span>
              </div>
            </div>
          </div>

          <div className="bg-zinc-100 dark:bg-zinc-900/50 p-8 rounded-2xl border border-zinc-200 dark:border-white/5 flex items-start gap-4">
            <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center text-primary flex-shrink-0">
              <AlertCircle size={20} />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-widest font-bold text-primary mb-2">Secure Payment</p>
              <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">Your payment information is encrypted and secure. We currently accept M-Pesa and Card payments upon delivery.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const PrivacyPolicy = () => (
  <div className="max-w-4xl mx-auto px-8 py-32 space-y-12">
    <h1 className="serif text-6xl font-bold text-zinc-900 dark:text-zinc-100">Privacy <span className="text-primary italic">Policy</span></h1>
    <div className="prose dark:prose-invert max-w-none space-y-8 text-zinc-600 dark:text-zinc-400 leading-relaxed">
      <section className="space-y-4">
        <h2 className="serif text-2xl font-bold text-zinc-900 dark:text-zinc-100">1. Information We Collect</h2>
        <p>We collect information you provide directly to us, such as when you create an account, make a purchase, or contact us for support. This may include your name, email address, shipping address, and payment information.</p>
      </section>
      <section className="space-y-4">
        <h2 className="serif text-2xl font-bold text-zinc-900 dark:text-zinc-100">2. How We Use Your Information</h2>
        <p>We use the information we collect to provide, maintain, and improve our services, to process your transactions, and to communicate with you about your orders and promotional offers.</p>
      </section>
      <section className="space-y-4">
        <h2 className="serif text-2xl font-bold text-zinc-900 dark:text-zinc-100">3. Information Sharing</h2>
        <p>We do not share your personal information with third parties except as described in this policy, such as with service providers who perform services on our behalf or as required by law.</p>
      </section>
    </div>
  </div>
);

const TermsOfService = () => (
  <div className="max-w-4xl mx-auto px-8 py-32 space-y-12">
    <h1 className="serif text-6xl font-bold text-zinc-900 dark:text-zinc-100">Terms of <span className="text-primary italic">Service</span></h1>
    <div className="prose dark:prose-invert max-w-none space-y-8 text-zinc-600 dark:text-zinc-400 leading-relaxed">
      <section className="space-y-4">
        <h2 className="serif text-2xl font-bold text-zinc-900 dark:text-zinc-100">1. Acceptance of Terms</h2>
        <p>By accessing or using Biggies Thrift Store, you agree to be bound by these Terms of Service and all applicable laws and regulations.</p>
      </section>
      <section className="space-y-4">
        <h2 className="serif text-2xl font-bold text-zinc-900 dark:text-zinc-100">2. Use of the Service</h2>
        <p>You agree to use the service only for lawful purposes and in accordance with these terms. You are responsible for maintaining the confidentiality of your account information.</p>
      </section>
      <section className="space-y-4">
        <h2 className="serif text-2xl font-bold text-zinc-900 dark:text-zinc-100">3. Intellectual Property</h2>
        <p>All content on this site, including text, graphics, logos, and images, is the property of Biggies Thrift Store and is protected by intellectual property laws.</p>
      </section>
    </div>
  </div>
);

const ImageUpload = ({ onUpload, currentImage }: { onUpload: (url: string) => void; currentImage?: string }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [preview, setPreview] = useState(currentImage);
  const [isCompressing, setIsCompressing] = useState(false);

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('Please upload an image file.');
      return;
    }

    setIsCompressing(true);
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        // Max dimensions for Firestore (aiming for ~200-300KB)
        const MAX_WIDTH = 1200;
        const MAX_HEIGHT = 1200;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        
        // Compress to JPEG with 0.7 quality
        const result = canvas.toDataURL('image/jpeg', 0.7);
        setPreview(result);
        onUpload(result);
        setIsCompressing(false);
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  return (
    <div 
      onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files[0];
        if (file) handleFile(file);
      }}
      className={cn(
        "relative w-full aspect-video rounded-2xl border-2 border-dashed transition-all flex flex-col items-center justify-center gap-4 overflow-hidden group cursor-pointer",
        isDragging ? "border-primary bg-primary/5" : "border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-zinc-950",
        preview ? "border-solid" : ""
      )}
      onClick={() => document.getElementById('file-upload')?.click()}
    >
      <input 
        id="file-upload"
        type="file" 
        className="hidden" 
        accept="image/*"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
        }}
      />
      
      {isCompressing && (
        <div className="absolute inset-0 bg-black/60 z-50 flex flex-col items-center justify-center gap-4 text-white">
          <Loader2 className="animate-spin" size={32} />
          <span className="text-[10px] uppercase tracking-widest font-bold">Compressing Piece...</span>
        </div>
      )}

      {preview ? (
        <>
          <img src={preview} alt="Preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" loading="lazy" />
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <div className="flex flex-col items-center gap-2 text-white">
              <Upload size={24} />
              <span className="text-[10px] uppercase tracking-widest font-bold">Change Image</span>
            </div>
          </div>
        </>
      ) : (
        <div className="flex flex-col items-center gap-3 text-zinc-400">
          <div className="w-12 h-12 rounded-full bg-zinc-100 dark:bg-zinc-900 flex items-center justify-center">
            <Upload size={20} />
          </div>
          <div className="text-center">
            <p className="text-[10px] uppercase tracking-widest font-bold text-zinc-900 dark:text-zinc-100">Drop your piece here</p>
            <p className="text-[8px] uppercase tracking-widest font-bold">or click to browse files</p>
          </div>
        </div>
      )}
    </div>
  );
};

const Storefront = ({ addToCart }: { addToCart: (p: Product) => void }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('All');
  const [maxPrice, setMaxPrice] = useState(100000);
  const [subcategory, setSubcategory] = useState('All');
  const [footwearSize, setFootwearSize] = useState('All');

  useEffect(() => {
    const q = query(collection(db, 'products'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
      setProducts(items);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const filteredProducts = products.filter(p => {
    const matchesCategory = category === 'All' || p.category === category;
    const matchesSubcategory = subcategory === 'All' || p.subcategory === subcategory;
    const matchesSize = category !== 'Footwear' || footwearSize === 'All' || p.size === footwearSize;
    const matchesPrice = p.price <= maxPrice;
    
    return matchesCategory && matchesSubcategory && matchesPrice && matchesSize;
  });

  const categories = ['All', 'Pants', 'Tops', 'Footwear', 'Caps'];
  const footWearSub = ['All', 'Sneakers', 'Slides', 'Clogs', 'Boots'];
  const footwearSizes = ['All', '36', '37', '38', '39', '40', '41', '42', '43', '44', '45'];

  return (
    <div className="pb-32">
      <div className="relative h-[80vh] overflow-hidden mb-24">
        <ParallaxImage 
          src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&q=80&w=1920" 
          alt="Vibrant Storefront" 
          className="w-full h-full"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/20 to-transparent flex flex-col items-center justify-center text-center px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-block mb-6 px-6 py-2 bg-primary/30 backdrop-blur-md rounded-full border border-white/20"
          >
            <span className="text-[10px] uppercase tracking-[0.4em] font-bold text-white">Est. 2026 • Nairobi</span>
          </motion.div>
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="serif text-7xl md:text-9xl font-bold leading-tight tracking-tight mb-8 text-white drop-shadow-2xl"
          >
            Biggies <br /> <span className="italic cursive text-primary lowercase text-6xl md:text-8xl">Thrift Store</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="serif italic text-2xl text-white/80 max-w-2xl mx-auto font-light drop-shadow-lg mb-12"
          >
            "Curating unique, sustainable fashion for the fashion-forward thrifter."
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
          >
            <button 
              onClick={() => {
                const element = document.getElementById('collection-grid');
                element?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="px-12 py-5 bg-white text-zinc-950 rounded-full text-xs uppercase tracking-[0.4em] font-bold hover:bg-primary hover:text-white transition-all shadow-2xl group flex items-center gap-3"
            >
              Explore the Vault
              <ChevronDown size={16} className="group-hover:translate-y-1 transition-transform" />
            </button>
          </motion.div>
        </div>
      </div>

      <Marquee products={products} />
      
      <div className="max-w-7xl mx-auto px-8">
        {/* Trending Section */}
        <div className="mb-32">
          <div className="flex items-end justify-between mb-12">
            <div className="space-y-4">
              <span className="text-[10px] uppercase tracking-[0.4em] font-bold text-primary">Vibe Check</span>
              <h2 className="serif text-5xl font-bold text-zinc-900 dark:text-zinc-100">Trending <span className="text-primary italic">Now</span></h2>
            </div>
            <p className="text-zinc-500 serif italic text-lg hidden md:block">Handpicked favorites for the season.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              { title: 'Retro Vibes', img: 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&q=80&w=800' },
              { title: 'Street Style', img: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=800' },
              { title: 'Classic Denim', img: 'https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&q=80&w=800' },
              { title: 'Bold Prints', img: 'https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?auto=format&fit=crop&q=80&w=800' }
            ].map((item, idx) => (
              <motion.div 
                key={idx}
                whileHover={{ y: -10 }}
                className="relative aspect-[4/5] rounded-2xl overflow-hidden group cursor-pointer"
              >
                <img src={item.img} alt={item.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" referrerPolicy="no-referrer" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end p-8">
                  <h3 className="serif text-2xl font-bold text-white">{item.title}</h3>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Style Inspiration Section */}
        <div className="mb-32">
          <div className="text-center space-y-4 mb-16">
            <span className="text-[10px] uppercase tracking-[0.4em] font-bold text-primary">Style Guide</span>
            <h2 className="serif text-6xl font-bold text-zinc-900 dark:text-zinc-100">Style <span className="text-primary italic">Inspiration</span></h2>
            <p className="text-zinc-500 serif italic text-xl max-w-2xl mx-auto">"Fashion is what you're offered four times a year by designers. And style is what you choose."</p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-8">
            <div className="space-y-4 md:space-y-8">
              <div className="aspect-[3/4] rounded-3xl overflow-hidden shadow-2xl">
                <img src="https://images.unsplash.com/photo-1539109136881-3be061092dea?auto=format&fit=crop&q=80&w=800" alt="" className="w-full h-full object-cover hover:scale-110 transition-transform duration-1000" loading="lazy" />
              </div>
              <div className="aspect-square rounded-3xl overflow-hidden shadow-2xl">
                <img src="https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&q=80&w=800" alt="" className="w-full h-full object-cover hover:scale-110 transition-transform duration-1000" loading="lazy" />
              </div>
            </div>
            <div className="space-y-4 md:space-y-8 pt-12">
              <div className="aspect-square rounded-3xl overflow-hidden shadow-2xl">
                <img src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&q=80&w=800" alt="" className="w-full h-full object-cover hover:scale-110 transition-transform duration-1000" loading="lazy" />
              </div>
              <div className="aspect-[3/4] rounded-3xl overflow-hidden shadow-2xl">
                <img src="https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&q=80&w=800" alt="" className="w-full h-full object-cover hover:scale-110 transition-transform duration-1000" loading="lazy" />
              </div>
            </div>
            <div className="space-y-4 md:space-y-8">
              <div className="aspect-[3/4] rounded-3xl overflow-hidden shadow-2xl">
                <img src="https://images.unsplash.com/photo-1485230895905-ec40ba36b9bc?auto=format&fit=crop&q=80&w=800" alt="" className="w-full h-full object-cover hover:scale-110 transition-transform duration-1000" loading="lazy" />
              </div>
              <div className="aspect-square rounded-3xl overflow-hidden shadow-2xl">
                <img src="https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&q=80&w=800" alt="" className="w-full h-full object-cover hover:scale-110 transition-transform duration-1000" loading="lazy" />
              </div>
            </div>
            <div className="space-y-4 md:space-y-8 pt-12">
              <div className="aspect-square rounded-3xl overflow-hidden shadow-2xl">
                <img src="https://images.unsplash.com/photo-1529139513402-e209979821ed?auto=format&fit=crop&q=80&w=800" alt="" className="w-full h-full object-cover hover:scale-110 transition-transform duration-1000" loading="lazy" />
              </div>
              <div className="aspect-[3/4] rounded-3xl overflow-hidden shadow-2xl">
                <img src="https://images.unsplash.com/photo-1512436991641-6745cdb1723f?auto=format&fit=crop&q=80&w=800" alt="" className="w-full h-full object-cover hover:scale-110 transition-transform duration-1000" loading="lazy" />
              </div>
            </div>
          </div>
        </div>

        {/* Prominent Filter Section */}
        <div id="collection-grid" className="mb-24 space-y-12">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8 bg-white dark:bg-zinc-900 p-8 rounded-2xl shadow-xl border border-zinc-200 dark:border-white/5">
            <div className="space-y-8 w-full">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-primary">
                    <Tag size={16} strokeWidth={2} />
                    <span className="text-[10px] uppercase tracking-[0.3em] font-bold">Category</span>
                  </div>
                  <div className="flex flex-wrap gap-4">
                    {categories.map((cat) => (
                      <button
                        key={cat}
                        onClick={() => {
                          setCategory(cat);
                          setSubcategory('All');
                          setFootwearSize('All');
                        }}
                        className={cn(
                          "px-4 py-2 rounded-lg text-[10px] uppercase tracking-[0.2em] font-bold transition-all",
                          category === cat 
                            ? "bg-primary text-white shadow-lg" 
                            : "bg-zinc-100 dark:bg-zinc-950 text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-800"
                        )}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-primary">
                    <DollarSign size={16} strokeWidth={2} />
                    <span className="text-[10px] uppercase tracking-[0.3em] font-bold">Price Range</span>
                  </div>
                  <div className="flex flex-col gap-4 pt-2">
                    <input 
                      type="range" 
                      min="0" 
                      max="100000" 
                      step="500"
                      value={maxPrice} 
                      onChange={(e) => setMaxPrice(parseInt(e.target.value))}
                      className="w-full h-2 bg-zinc-100 dark:bg-zinc-950 rounded-lg appearance-none cursor-pointer accent-primary"
                    />
                    <div className="flex justify-between text-[10px] uppercase tracking-widest font-bold text-zinc-500">
                      <span>Min: KSh 0</span>
                      <span className="text-primary">Max: KSh {maxPrice.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              </div>

              {category === 'Footwear' && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="space-y-8 pt-4 border-t border-white/5"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 text-accent">
                        <SlidersHorizontal size={16} strokeWidth={2} />
                        <span className="text-[10px] uppercase tracking-[0.3em] font-bold">Footwear Type</span>
                      </div>
                      <div className="flex flex-wrap gap-4">
                        {footWearSub.map((sub) => (
                          <button
                            key={sub}
                            onClick={() => setSubcategory(sub)}
                            className={cn(
                              "px-4 py-2 rounded-lg text-[10px] uppercase tracking-[0.2em] font-bold transition-all",
                              subcategory === sub 
                                ? "bg-accent text-zinc-950 shadow-lg" 
                                : "bg-zinc-950 text-zinc-500 hover:bg-zinc-800"
                            )}
                          >
                            {sub}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="flex items-center gap-2 text-accent">
                        <Filter size={16} strokeWidth={2} />
                        <span className="text-[10px] uppercase tracking-[0.3em] font-bold">Size (EU/UK)</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {footwearSizes.map((size) => (
                          <button
                            key={size}
                            onClick={() => setFootwearSize(size)}
                            className={cn(
                              "w-10 h-10 rounded-lg text-[10px] font-bold transition-all flex items-center justify-center",
                              footwearSize === size 
                                ? "bg-accent text-zinc-950 shadow-lg" 
                                : "bg-zinc-950 text-zinc-500 hover:bg-zinc-800"
                            )}
                          >
                            {size}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </div>

            <div className="lg:w-px lg:h-32 bg-white/5 hidden lg:block" />

            <div className="flex flex-col items-center lg:items-end gap-2 min-w-[120px]">
              <span className="text-[10px] uppercase tracking-[0.3em] font-bold text-zinc-700">Collection</span>
              <span className="serif italic text-4xl text-primary">{filteredProducts.length}</span>
              <span className="text-[10px] uppercase tracking-[0.3em] font-bold text-zinc-700">Items</span>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-32">
            <Loader2 className="animate-spin text-primary" size={40} strokeWidth={1} />
          </div>
        ) : (
          <motion.div 
            layout
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-16"
          >
            <AnimatePresence mode="popLayout">
              {filteredProducts.map((product, idx) => (
                <ProductCard key={product.id} product={product} index={idx} addToCart={addToCart} />
              ))}
            </AnimatePresence>
          </motion.div>
        )}

        {!loading && filteredProducts.length === 0 && (
          <div className="text-center py-40 border border-white/10 rounded-sm">
            <Package className="mx-auto text-zinc-800 mb-6" size={60} strokeWidth={1} />
            <p className="serif italic text-3xl text-zinc-600">The vault is currently empty.</p>
          </div>
        )}

        {/* Newsletter Section */}
        <div className="mt-32 bg-zinc-900 rounded-[3rem] p-12 md:p-24 relative overflow-hidden border border-white/5">
          <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 blur-[120px] rounded-full -mr-48 -mt-48" />
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-accent/5 blur-[120px] rounded-full -ml-48 -mb-48" />
          
          <div className="relative z-10 max-w-2xl mx-auto text-center space-y-12">
            <div className="space-y-4">
              <span className="text-[10px] uppercase tracking-[0.4em] font-bold text-primary">Join the Inner Circle</span>
              <h2 className="serif text-5xl md:text-7xl font-bold text-white">Get Early <span className="text-primary italic">Access</span></h2>
              <p className="text-zinc-400 serif italic text-xl">Be the first to know about new drops, exclusive sales, and style guides.</p>
            </div>
            
            <form className="flex flex-col md:flex-row gap-4">
              <input 
                type="email" 
                placeholder="Enter your email" 
                className="flex-grow bg-white/5 border border-white/10 rounded-2xl px-8 py-5 text-white focus:border-primary outline-none transition-all"
              />
              <button className="px-12 py-5 bg-primary text-white rounded-2xl text-xs uppercase tracking-[0.3em] font-bold hover:opacity-90 transition-all shadow-xl whitespace-nowrap">
                Subscribe
              </button>
            </form>
            <p className="text-[10px] uppercase tracking-widest font-bold text-zinc-600">No spam. Just pure vintage inspiration.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

const About = () => {
  return (
    <div className="bg-zinc-950">
      <div className="max-w-7xl mx-auto px-8 py-32">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-24 items-center mb-32">
          <div className="space-y-10">
            <div className="space-y-4">
              <span className="text-[10px] uppercase tracking-[0.4em] font-bold text-primary">Our Story</span>
              <h1 className="serif text-7xl font-bold text-zinc-100 leading-tight">Curating <span className="text-primary italic">History</span>, One Piece at a Time.</h1>
            </div>
            <p className="text-xl text-zinc-500 serif italic leading-relaxed">
              Biggies Thrift Store began in the heart of Nairobi with a simple mission: to make high-quality, unique vintage fashion accessible while promoting a more sustainable way to shop.
            </p>
            <div className="space-y-6 text-zinc-400 leading-relaxed">
              <p>We believe that every piece of clothing has a story to tell. In a world of fast fashion, we choose to look back at the craftsmanship and character of the past. Our collection is hand-picked, ensuring that every item in our vault meets our standards of quality and style.</p>
              <p>Sustainability is at our core. By giving pre-loved garments a new life, we're reducing waste and celebrating the timeless nature of great design.</p>
            </div>
          </div>
          <div className="relative">
            <div className="aspect-[4/5] rounded-3xl overflow-hidden shadow-2xl border border-white/5">
              <img src="https://images.unsplash.com/photo-1520006403909-838d6b92c22e?auto=format&fit=crop&q=80&w=1200" alt="Vibrant Thrift Store" className="w-full h-full object-cover" loading="lazy" />
            </div>
            <div className="absolute -bottom-12 -left-12 bg-zinc-900 p-10 rounded-2xl shadow-xl border border-white/5 max-w-xs hidden md:block">
              <p className="serif italic text-2xl text-primary mb-2">"Fashion fades, only style remains the same."</p>
              <p className="text-[10px] uppercase tracking-widest font-bold text-zinc-500">— Coco Chanel</p>
            </div>
          </div>
        </div>

        <div className="mt-32 space-y-12">
          <div className="text-center space-y-4">
            <span className="text-[10px] uppercase tracking-[0.4em] font-bold text-primary">Logistics</span>
            <h2 className="serif text-5xl font-bold text-white">Delivery <span className="text-primary italic">Rates</span></h2>
            <p className="text-zinc-500 serif italic text-xl">Transparent shipping across Kenya.</p>
          </div>
          
          <div className="bg-zinc-900/50 rounded-3xl border border-white/5 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-zinc-900 border-b border-white/5">
                    <th className="p-8 text-[10px] uppercase tracking-widest font-bold text-zinc-500">Destination</th>
                    <th className="p-8 text-[10px] uppercase tracking-widest font-bold text-zinc-500">Rate (KES)</th>
                    <th className="p-8 text-[10px] uppercase tracking-widest font-bold text-zinc-500">Recommended Service</th>
                    <th className="p-8 text-[10px] uppercase tracking-widest font-bold text-zinc-500">Timeline</th>
                  </tr>
                </thead>
                <tbody>
                  {DELIVERY_OPTIONS.map((option, idx) => (
                    <tr key={idx} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                      <td className="p-8 font-bold text-zinc-100">{option.destination}</td>
                      <td className="p-8 text-primary font-bold">{option.rate}</td>
                      <td className="p-8 text-zinc-400 text-sm">{option.service}</td>
                      <td className="p-8 text-zinc-400 text-sm italic">{option.timeline}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
          {[
            { title: 'Hand-Picked', desc: 'Every item is individually selected for its quality, style, and history.' },
            { title: 'Sustainable', desc: 'Choosing vintage is a powerful statement against the waste of fast fashion.' },
            { title: 'Unique', desc: 'Find pieces that help you stand out and express your true individual style.' }
          ].map((feature, idx) => (
            <div key={idx} className="bg-zinc-900 p-12 rounded-3xl shadow-lg border border-white/5 space-y-6">
              <div className="w-12 h-12 bg-primary/20 rounded-xl flex items-center justify-center text-primary font-bold serif text-xl">
                0{idx + 1}
              </div>
              <h3 className="serif text-3xl font-bold text-zinc-100">{feature.title}</h3>
              <p className="text-zinc-500 leading-relaxed">{feature.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const Contact = () => {
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('sending');
    try {
      await addDoc(collection(db, 'messages'), {
        ...formData,
        status: 'unresolved',
        createdAt: serverTimestamp()
      });
      setStatus('sent');
      setFormData({ name: '', email: '', subject: '', message: '' });
      setTimeout(() => setStatus('idle'), 5000);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'messages');
      setStatus('idle');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-8 py-32">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-24">
        <div className="space-y-12">
          <div className="space-y-4">
            <span className="text-[10px] uppercase tracking-[0.4em] font-bold text-primary">Contact Us</span>
            <h1 className="serif text-7xl font-bold leading-tight text-zinc-100">Let's <span className="text-primary italic">Connect</span>.</h1>
          </div>
          <p className="text-xl text-zinc-500 serif italic leading-relaxed">
            Have a question about a piece? Want to sell your vintage collection? Or just want to say hi? We'd love to hear from you.
          </p>
          
          <div className="space-y-8 pt-10 border-t border-white/5">
            <div>
              <h4 className="text-[10px] uppercase tracking-widest font-bold text-zinc-500 mb-2">Visit Us</h4>
              <p className="serif text-2xl font-bold text-zinc-100">Nairobi, Kenya</p>
              <p className="text-zinc-500">123 Vintage Lane, Westlands</p>
            </div>
            <div>
              <h4 className="text-[10px] uppercase tracking-widest font-bold text-zinc-500 mb-2">Email Us</h4>
              <p className="serif text-2xl font-bold text-zinc-100">hello@biggiesthrift.com</p>
            </div>
            <div>
              <h4 className="text-[10px] uppercase tracking-widest font-bold text-zinc-500 mb-2">WhatsApp Us</h4>
              <a 
                href={`https://wa.me/${ADMIN_WHATSAPP}`} 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center gap-3 px-6 py-4 bg-[#25D366] text-white rounded-2xl font-bold hover:opacity-90 transition-all shadow-lg w-fit group"
              >
                <MessageCircle size={20} className="group-hover:scale-110 transition-transform" />
                Chat on WhatsApp
              </a>
            </div>
          </div>
        </div>

        <div className="bg-zinc-900 p-12 rounded-3xl shadow-2xl border border-white/5">
          <form onSubmit={handleSubmit} className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-2">
                <label className="text-[10px] uppercase tracking-widest font-bold text-zinc-500">Your Name</label>
                <input 
                  required
                  type="text" 
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  className="w-full py-3 bg-transparent border-b border-white/5 focus:border-primary outline-none transition-all text-zinc-100"
                  placeholder="John Doe"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] uppercase tracking-widest font-bold text-zinc-500">Email Address</label>
                <input 
                  required
                  type="email" 
                  value={formData.email}
                  onChange={e => setFormData({...formData, email: e.target.value})}
                  className="w-full py-3 bg-transparent border-b border-white/5 focus:border-primary outline-none transition-all text-zinc-100"
                  placeholder="john@example.com"
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-widest font-bold text-zinc-500">Subject</label>
              <input 
                required
                type="text" 
                value={formData.subject}
                onChange={e => setFormData({...formData, subject: e.target.value})}
                className="w-full py-3 bg-transparent border-b border-white/5 focus:border-primary outline-none transition-all text-zinc-100"
                placeholder="How can we help?"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-widest font-bold text-zinc-500">Message</label>
              <textarea 
                required
                value={formData.message}
                onChange={e => setFormData({...formData, message: e.target.value})}
                className="w-full py-3 bg-transparent border-b border-white/5 focus:border-primary outline-none transition-all h-40 resize-none text-zinc-100"
                placeholder="Write your message here..."
              />
            </div>
            <button 
              disabled={status !== 'idle'}
              type="submit"
              className="w-full py-6 bg-primary text-white rounded-xl text-xs uppercase tracking-[0.3em] font-bold hover:opacity-90 transition-all shadow-lg flex items-center justify-center gap-3"
            >
              {status === 'sending' ? <Loader2 className="animate-spin" size={20} /> : status === 'sent' ? 'Message Sent!' : 'Send Message'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

const AdminPanel = ({ isAdmin }: { isAdmin: boolean }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'products' | 'messages' | 'inventory' | 'orders'>('dashboard');
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: string; type: 'product' | 'message' } | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    originalPrice: '',
    imageUrl: '',
    images: [] as string[],
    category: 'Pants',
    subcategory: 'All',
    size: '',
    color: '',
    condition: 'Excellent',
    stockQuantity: '1',
    inStock: true
  });

  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  useEffect(() => {
    if (!isAdmin) return;
    
    const qProducts = query(collection(db, 'products'), orderBy('createdAt', 'desc'));
    const unsubProducts = onSnapshot(qProducts, (snapshot) => {
      setProducts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product)));
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'products');
    });

    const qMessages = query(collection(db, 'messages'), orderBy('createdAt', 'desc'));
    const unsubMessages = onSnapshot(qMessages, (snapshot) => {
      setMessages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Message)));
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'messages');
    });

    const qOrders = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
    const unsubOrders = onSnapshot(qOrders, (snapshot) => {
      setOrders(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order)));
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'orders');
    });

    return () => {
      unsubProducts();
      unsubMessages();
      unsubOrders();
    };
  }, [isAdmin]);

  const showNotification = (message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ message, type });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Basic validation
    const priceNum = parseFloat(formData.price);
    const stockNum = parseInt(formData.stockQuantity);
    
    if (isNaN(priceNum) || isNaN(stockNum)) {
      showNotification('Please enter valid numerical values for price and stock', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const productData: any = {
        ...formData,
        price: priceNum,
        originalPrice: formData.originalPrice ? parseFloat(formData.originalPrice) : null,
        stockQuantity: stockNum,
        images: formData.imageUrl ? Array.from(new Set([formData.imageUrl, ...formData.images])) : formData.images,
        updatedAt: serverTimestamp(),
      };
      
      if (editingId) {
        await updateDoc(doc(db, 'products', editingId), productData);
        showNotification('Piece successfully updated in the vault');
      } else {
        productData.createdAt = serverTimestamp();
        await addDoc(collection(db, 'products'), productData);
        showNotification('Piece successfully added to the vault');
      }
      
      cancelEditing();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'products');
      showNotification(editingId ? 'Failed to update piece' : 'Failed to add piece', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const startEditing = (product: Product) => {
    setEditingId(product.id);
    setFormData({
      name: product.name,
      description: product.description || '',
      price: product.price.toString(),
      originalPrice: product.originalPrice?.toString() || '',
      imageUrl: product.imageUrl,
      images: product.images || [],
      category: product.category,
      subcategory: product.subcategory || 'All',
      size: product.size,
      color: product.color,
      condition: product.condition,
      stockQuantity: product.stockQuantity.toString(),
      inStock: product.inStock
    });
    setActiveTab('products');
    // Smooth scroll to top of form
    const formElement = document.getElementById('admin-product-form');
    if (formElement) {
      formElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const cancelEditing = () => {
    setEditingId(null);
    setFormData({
      name: '', description: '', price: '', originalPrice: '', imageUrl: '', images: [],
      category: 'Pants', subcategory: 'All', size: '', color: '', condition: 'Excellent',
      stockQuantity: '1', inStock: true
    });
  };

  const handleDelete = async (id: string) => {
    setDeleteConfirm({ id, type: 'product' });
  };

  const confirmDelete = async () => {
    if (!deleteConfirm) return;
    
    const { id, type } = deleteConfirm;
    setDeleteConfirm(null);
    
    try {
      if (type === 'product') {
        await deleteDoc(doc(db, 'products', id));
        showNotification('Piece removed from vault');
        if (editingId === id) cancelEditing();
      } else {
        await deleteDoc(doc(db, 'messages', id));
        showNotification('Inquiry deleted');
      }
    } catch (error) {
      handleFirestoreError(error, type === 'product' ? OperationType.DELETE : OperationType.DELETE, `${type}s/${id}`);
      showNotification(`Failed to remove ${type}`, 'error');
    }
  };

  const toggleMessageStatus = async (id: string, currentStatus: string) => {
    const newStatus = currentStatus === 'resolved' ? 'unresolved' : 'resolved';
    try {
      await updateDoc(doc(db, 'messages', id), { status: newStatus });
      showNotification(`Message marked as ${newStatus}`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `messages/${id}`);
      showNotification('Failed to update message', 'error');
    }
  };

  const toggleProductStock = async (id: string, currentInStock: boolean) => {
    try {
      await updateDoc(doc(db, 'products', id), { inStock: !currentInStock });
      showNotification(`Stock status updated`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `products/${id}`);
      showNotification('Failed to update status', 'error');
    }
  };

  const deleteMessage = async (id: string) => {
    setDeleteConfirm({ id, type: 'message' });
  };

  const updateStockQuantity = async (id: string, newQuantity: number) => {
    if (newQuantity < 0) return;
    try {
      await updateDoc(doc(db, 'products', id), { 
        stockQuantity: newQuantity,
        inStock: newQuantity > 0
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `products/${id}`);
      showNotification('Failed to update quantity', 'error');
    }
  };

  const updateOrderStatus = async (id: string, newStatus: Order['status']) => {
    try {
      await updateDoc(doc(db, 'orders', id), { status: newStatus });
      showNotification(`Order status updated to ${newStatus}`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${id}`);
      showNotification('Failed to update order status', 'error');
    }
  };

  if (!isAdmin) return null;

  return (
    <div className="min-h-screen bg-white dark:bg-zinc-950 flex flex-col transition-colors duration-300">
      {/* Header Bar */}
      <div className="h-[64px] min-h-[64px] flex items-center justify-between px-8 border-b border-zinc-200 dark:border-white/5">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary border border-primary/20">
              <LayoutDashboard size={20} />
            </div>
            <div>
              <h2 className="serif text-lg font-bold text-zinc-900 dark:text-zinc-100 tracking-tight">Admin Control</h2>
              <p className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold">Management Suite</p>
            </div>
          </div>
          
          <div className="hidden md:flex items-center gap-3 pl-6 border-l border-zinc-200 dark:border-white/10">
            <div className="flex flex-col">
              <span className="text-[10px] uppercase tracking-widest font-bold text-zinc-500">Vault</span>
              <span className="text-sm font-bold text-zinc-900 dark:text-zinc-100">{products.length} Items</span>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] uppercase tracking-widest font-bold text-zinc-500">Inquiries</span>
              <span className="text-sm font-bold text-primary">{messages.filter(m => m.status === 'unresolved').length} New</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-8">
          <div className="flex bg-zinc-100 dark:bg-zinc-900/50 p-1 rounded-xl border border-zinc-200 dark:border-white/5" onClick={(e) => e.stopPropagation()}>
            {(['dashboard', 'products', 'inventory', 'orders', 'messages'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={cn(
                  "px-6 py-2 rounded-lg text-[10px] uppercase tracking-[0.2em] font-bold transition-all flex items-center gap-2",
                  activeTab === tab 
                    ? "bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-lg border border-zinc-200 dark:border-white/10" 
                    : "text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300"
                )}
              >
                {tab === 'dashboard' && <BarChart3 size={14} />}
                {tab === 'products' && <Plus size={14} />}
                {tab === 'inventory' && <Package size={14} />}
                {tab === 'orders' && <ShoppingBag size={14} />}
                {tab === 'messages' && <Mail size={14} />}
                {tab}
              </button>
            ))}
          </div>
          
          <div className="flex items-center gap-4">
            <AnimatePresence>
              {notification && (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className={cn(
                    "px-4 py-2 rounded-lg text-[10px] uppercase tracking-widest font-bold flex items-center gap-2 border",
                    notification.type === 'success' ? "bg-success/10 text-success border-success/20" : "bg-red-500/10 text-red-500 border-red-500/20"
                  )}
                >
                  {notification.type === 'success' ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                  {notification.message}
                </motion.div>
              )}
            </AnimatePresence>
            <Link 
              to="/"
              className="p-2.5 text-zinc-500 hover:text-primary transition-colors bg-zinc-100 dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-white/5"
              title="Back to Store"
            >
              <ArrowLeft size={18} />
            </Link>
          </div>
        </div>
      </div>

      <div className="flex-grow overflow-y-auto p-8 custom-scrollbar bg-zinc-50 dark:bg-zinc-950/50">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {activeTab === 'dashboard' && (
              <div className="space-y-12">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  <div className="bg-white dark:bg-zinc-900 p-8 rounded-3xl border border-zinc-200 dark:border-white/5 shadow-xl space-y-6">
                    <div className="flex items-center justify-between">
                      <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
                        <TrendingUp size={24} />
                      </div>
                      <span className="text-[10px] uppercase tracking-widest font-bold text-success bg-success/10 px-3 py-1 rounded-full">+12% vs last month</span>
                    </div>
                    <div>
                      <h4 className="text-[10px] uppercase tracking-widest font-bold text-zinc-500 mb-1">Projected Revenue</h4>
                      <p className="text-4xl font-bold text-zinc-900 dark:text-zinc-100">KSh {(products.reduce((acc, p) => acc + (p.price * p.stockQuantity), 0) * 0.4).toLocaleString()}</p>
                    </div>
                    <div className="h-32 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={[
                          { name: 'W1', val: 4000 },
                          { name: 'W2', val: 3000 },
                          { name: 'W3', val: 5000 },
                          { name: 'W4', val: 4500 },
                        ]}>
                          <defs>
                            <linearGradient id="colorVal" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#d4af37" stopOpacity={0.3}/>
                              <stop offset="95%" stopColor="#d4af37" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <Area type="monotone" dataKey="val" stroke="#d4af37" fillOpacity={1} fill="url(#colorVal)" strokeWidth={2} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="bg-white dark:bg-zinc-900 p-8 rounded-3xl border border-zinc-200 dark:border-white/5 shadow-xl space-y-6">
                    <div className="flex items-center justify-between">
                      <div className="w-12 h-12 bg-accent/10 rounded-2xl flex items-center justify-center text-accent">
                        <PieChartIcon size={24} />
                      </div>
                      <span className="text-[10px] uppercase tracking-widest font-bold text-zinc-500">Inventory Mix</span>
                    </div>
                    <div className="h-48 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={Object.entries(products.reduce((acc, p) => {
                              acc[p.category] = (acc[p.category] || 0) + 1;
                              return acc;
                            }, {} as Record<string, number>)).map(([name, value]) => ({ name, value }))}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={80}
                            paddingAngle={5}
                            dataKey="value"
                          >
                            {['#d4af37', '#8b4513', '#2c3e50', '#7f8c8d', '#95a5a6'].map((color, index) => (
                              <Cell key={`cell-${index}`} fill={color} />
                            ))}
                          </Pie>
                          <Tooltip 
                            contentStyle={{ backgroundColor: '#18181b', border: 'none', borderRadius: '12px', fontSize: '10px' }}
                            itemStyle={{ color: '#fff' }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="flex flex-wrap gap-4 justify-center">
                      {Object.keys(products.reduce((acc, p) => {
                        acc[p.category] = (acc[p.category] || 0) + 1;
                        return acc;
                      }, {} as Record<string, number>)).map((cat, idx) => (
                        <div key={cat} className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: ['#d4af37', '#8b4513', '#2c3e50', '#7f8c8d', '#95a5a6'][idx % 5] }} />
                          <span className="text-[8px] uppercase tracking-widest font-bold text-zinc-500">{cat}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white dark:bg-zinc-900 p-8 rounded-3xl border border-zinc-200 dark:border-white/5 shadow-xl space-y-6">
                    <div className="flex items-center justify-between">
                      <div className="w-12 h-12 bg-zinc-100 dark:bg-zinc-800 rounded-2xl flex items-center justify-center text-zinc-500">
                        <Camera size={24} />
                      </div>
                      <span className="text-[10px] uppercase tracking-widest font-bold text-zinc-500">Recent Activity</span>
                    </div>
                    <div className="space-y-4">
                      {products.slice(0, 3).map((p, idx) => (
                        <div key={idx} className="flex items-center gap-4 p-3 bg-zinc-50 dark:bg-zinc-950 rounded-xl border border-zinc-200 dark:border-white/5">
                          <img src={p.imageUrl} className="w-10 h-10 rounded-lg object-cover" alt="" />
                          <div>
                            <p className="text-[10px] uppercase tracking-widest font-bold text-zinc-900 dark:text-zinc-100">{p.name}</p>
                            <p className="text-[8px] text-zinc-500">Added to vault</p>
                          </div>
                          <span className="ml-auto text-[8px] font-bold text-primary">KSh {p.price.toLocaleString()}</span>
                        </div>
                      ))}
                      {messages.slice(0, 2).map((m, idx) => (
                        <div key={`msg-${idx}`} className="flex items-center gap-4 p-3 bg-zinc-50 dark:bg-zinc-950 rounded-xl border border-zinc-200 dark:border-white/5">
                          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                            <Mail size={16} />
                          </div>
                          <div>
                            <p className="text-[10px] uppercase tracking-widest font-bold text-zinc-900 dark:text-zinc-100">{m.name}</p>
                            <p className="text-[8px] text-zinc-500">New inquiry received</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="bg-white dark:bg-zinc-900 p-8 rounded-3xl border border-zinc-200 dark:border-white/5 shadow-xl">
                  <div className="flex items-center justify-between mb-8">
                    <h4 className="serif text-2xl font-bold text-zinc-900 dark:text-zinc-100">Price Distribution</h4>
                    <span className="text-[10px] uppercase tracking-widest font-bold text-zinc-500">Across all categories</span>
                  </div>
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={[
                        { range: '< 5k', count: products.filter(p => p.price < 5000).length },
                        { range: '5k-15k', count: products.filter(p => p.price >= 5000 && p.price <= 15000).length },
                        { range: '15k-30k', count: products.filter(p => p.price > 15000 && p.price <= 30000).length },
                        { range: '30k+', count: products.filter(p => p.price > 30000).length },
                      ]}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#333" vertical={false} />
                        <XAxis dataKey="range" stroke="#666" fontSize={10} tickLine={false} axisLine={false} />
                        <YAxis stroke="#666" fontSize={10} tickLine={false} axisLine={false} />
                        <Tooltip 
                          cursor={{ fill: 'rgba(212, 175, 55, 0.1)' }}
                          contentStyle={{ backgroundColor: '#18181b', border: 'none', borderRadius: '12px', fontSize: '10px' }}
                          itemStyle={{ color: '#fff' }}
                        />
                        <Bar dataKey="count" fill="#d4af37" radius={[4, 4, 0, 0]} barSize={40} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'products' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-12" id="admin-product-form">
                <div className="lg:col-span-4">
                  <div className="bg-white dark:bg-zinc-900 p-8 rounded-2xl border border-zinc-200 dark:border-white/5 space-y-8 sticky top-0">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center text-primary">
                          {editingId ? <Pencil size={18} /> : <Plus size={18} />}
                        </div>
                        <h3 className="serif text-2xl font-bold text-zinc-900 dark:text-zinc-100">
                          {editingId ? 'Edit Piece' : 'Add New Piece'}
                        </h3>
                      </div>
                      
                      <form onSubmit={handleSubmit} className="space-y-6">
                        {editingId && (
                          <div className="p-4 bg-primary/10 rounded-xl border border-primary/20 flex items-center justify-between">
                            <span className="text-[10px] uppercase tracking-widest font-bold text-primary">Editing Mode</span>
                            <button 
                              type="button"
                              onClick={cancelEditing}
                              className="text-[10px] uppercase tracking-widest font-bold text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
                            >
                              Cancel
                            </button>
                          </div>
                        )}
                      <div className="space-y-2">
                        <label className="text-[10px] uppercase tracking-widest font-bold text-zinc-500">Product Name</label>
                        <input 
                          required
                          type="text" 
                          value={formData.name}
                          onChange={(e) => setFormData({...formData, name: e.target.value})}
                          className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-white/5 rounded-xl px-4 py-3 text-zinc-900 dark:text-zinc-100 text-sm focus:border-primary outline-none transition-colors"
                          placeholder="e.g. Vintage Denim Jacket"
                        />
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-[10px] uppercase tracking-widest font-bold text-zinc-500">Price (KSh)</label>
                          <input 
                            required
                            type="number" 
                            step="1"
                            value={formData.price}
                            onChange={(e) => setFormData({...formData, price: e.target.value})}
                            className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-white/5 rounded-xl px-4 py-3 text-zinc-900 dark:text-zinc-100 text-sm focus:border-primary outline-none transition-colors"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] uppercase tracking-widest font-bold text-zinc-500">Size</label>
                          <input 
                            required
                            type="text" 
                            value={formData.size}
                            onChange={(e) => setFormData({...formData, size: e.target.value})}
                            className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-white/5 rounded-xl px-4 py-3 text-zinc-900 dark:text-zinc-100 text-sm focus:border-primary outline-none transition-colors"
                            placeholder="M, 32, 10..."
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-[10px] uppercase tracking-widest font-bold text-zinc-500">Category</label>
                          <select 
                            value={formData.category}
                            onChange={(e) => setFormData({...formData, category: e.target.value})}
                            className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-white/5 rounded-xl px-4 py-3 text-zinc-900 dark:text-zinc-100 text-sm focus:border-primary outline-none transition-colors appearance-none"
                          >
                            <option>Pants</option>
                            <option>Tops</option>
                            <option>Footwear</option>
                            <option>Caps</option>
                            <option>Accessories</option>
                          </select>
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] uppercase tracking-widest font-bold text-zinc-500">Condition</label>
                          <select 
                            value={formData.condition}
                            onChange={(e) => setFormData({...formData, condition: e.target.value})}
                            className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-white/5 rounded-xl px-4 py-3 text-zinc-900 dark:text-zinc-100 text-sm focus:border-primary outline-none transition-colors appearance-none"
                          >
                            <option>New</option>
                            <option>Excellent</option>
                            <option>Good</option>
                            <option>Fair</option>
                          </select>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <label className="text-[10px] uppercase tracking-widest font-bold text-zinc-500">Piece Imagery</label>
                        <ImageUpload 
                          onUpload={(url) => setFormData({...formData, imageUrl: url})} 
                          currentImage={formData.imageUrl}
                        />
                        <div className="space-y-2">
                          <label className="text-[10px] uppercase tracking-widest font-bold text-zinc-500">Or Image URL</label>
                          <input 
                            type="url" 
                            value={formData.imageUrl}
                            onChange={(e) => setFormData({...formData, imageUrl: e.target.value})}
                            className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-white/5 rounded-xl px-4 py-3 text-zinc-900 dark:text-zinc-100 text-sm focus:border-primary outline-none transition-colors"
                            placeholder="https://images.unsplash.com/..."
                          />
                        </div>
                      </div>

                      <button 
                        disabled={isSubmitting}
                        className="w-full py-4 bg-zinc-900 dark:bg-primary text-white rounded-xl text-[10px] uppercase tracking-[0.2em] font-bold hover:opacity-90 transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        {isSubmitting ? <Loader2 className="animate-spin" size={16} /> : editingId ? <Pencil size={16} /> : <Plus size={16} />}
                        {editingId ? 'Update in Vault' : 'Publish to Store'}
                      </button>
                    </form>
                  </div>
                </div>

                <div className="lg:col-span-8">
                  <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-white/5 overflow-hidden shadow-xl">
                    <div className="p-6 border-b border-zinc-200 dark:border-white/5 bg-zinc-50 dark:bg-zinc-950/50 flex justify-between items-center">
                      <h4 className="serif text-xl font-bold text-zinc-900 dark:text-zinc-100">Live Collection</h4>
                      <span className="text-[10px] uppercase tracking-widest font-bold text-zinc-500">{products.length} Total Pieces</span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-zinc-50 dark:bg-zinc-950/30 border-b border-zinc-200 dark:border-white/5">
                            <th className="p-6 text-[10px] uppercase tracking-widest font-bold text-zinc-500">Piece</th>
                            <th className="p-6 text-[10px] uppercase tracking-widest font-bold text-zinc-500">Category</th>
                            <th className="p-6 text-[10px] uppercase tracking-widest font-bold text-zinc-500">Price</th>
                            <th className="p-6 text-[10px] uppercase tracking-widest font-bold text-zinc-500">Status</th>
                            <th className="p-6 text-[10px] uppercase tracking-widest font-bold text-zinc-500 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {products.map((product) => (
                            <tr key={product.id} className="border-b border-zinc-200 dark:border-white/5 hover:bg-zinc-50 dark:hover:bg-zinc-950/30 transition-colors group">
                              <td className="p-6">
                                <div className="flex items-center gap-4">
                                  <div className="w-12 h-16 rounded-lg overflow-hidden border border-zinc-200 dark:border-white/10 flex-shrink-0">
                                    <img src={product.imageUrl} className="w-full h-full object-cover" alt="" referrerPolicy="no-referrer" loading="lazy" />
                                  </div>
                                  <div>
                                    <p className="font-bold text-zinc-900 dark:text-zinc-100">{product.name}</p>
                                    <p className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold">Size {product.size}</p>
                                  </div>
                                </div>
                              </td>
                              <td className="p-6">
                                <span className="px-3 py-1 bg-zinc-100 dark:bg-zinc-950 rounded-full text-[10px] font-bold text-zinc-500 dark:text-zinc-400 border border-zinc-200 dark:border-white/5">
                                  {product.category}
                                </span>
                              </td>
                              <td className="p-6 font-bold text-primary">KSh {product.price.toLocaleString()}</td>
                              <td className="p-6">
                                <button 
                                  onClick={() => toggleProductStock(product.id, product.inStock)}
                                  className={cn(
                                    "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border transition-all",
                                    product.inStock 
                                      ? "bg-success/10 text-success border-success/20 hover:bg-success/20" 
                                      : "bg-red-500/10 text-red-500 border-red-500/20 hover:bg-red-500/20"
                                  )}
                                >
                                  {product.inStock ? 'In Vault' : 'Sold Out'}
                                </button>
                              </td>
                              <td className="p-6 text-right">
                                <div className="flex items-center justify-end gap-2">
                                  <button 
                                    onClick={() => startEditing(product)}
                                    className="p-2 text-zinc-400 hover:text-primary transition-colors bg-zinc-50 dark:bg-zinc-950 rounded-lg border border-zinc-200 dark:border-white/5"
                                    title="Edit Piece"
                                  >
                                    <Pencil size={16} />
                                  </button>
                                  <button 
                                    onClick={() => handleDelete(product.id)}
                                    className="p-2 text-zinc-400 hover:text-red-500 transition-colors bg-zinc-50 dark:bg-zinc-950 rounded-lg border border-zinc-200 dark:border-white/5"
                                    title="Delete Piece"
                                  >
                                    <Trash2 size={16} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'inventory' && (
              <div className="space-y-12">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  {[
                    { label: 'Vault Value', value: `KSh ${products.reduce((acc, p) => acc + (p.price * p.stockQuantity), 0).toLocaleString()}`, icon: DollarSign, color: 'text-primary', bg: 'bg-primary/10' },
                    { label: 'Total Stock', value: products.reduce((acc, p) => acc + p.stockQuantity, 0), icon: Package, color: 'text-accent', bg: 'bg-accent/10' },
                    { label: 'Sold Out', value: products.filter(p => !p.inStock).length, icon: AlertCircle, color: 'text-red-500', bg: 'bg-red-500/10' },
                    { label: 'Categories', value: new Set(products.map(p => p.category)).size, icon: Tag, color: 'text-zinc-900 dark:text-zinc-100', bg: 'bg-zinc-100 dark:bg-zinc-800' }
                  ].map((stat, idx) => (
                    <div key={idx} className="bg-white dark:bg-zinc-900 p-8 rounded-2xl border border-zinc-200 dark:border-white/5 flex items-center gap-6 shadow-lg">
                      <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center border border-zinc-200 dark:border-white/5", stat.bg, stat.color)}>
                        <stat.icon size={28} />
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-widest font-bold text-zinc-500 mb-1">{stat.label}</p>
                        <p className="text-3xl font-bold text-zinc-900 dark:text-zinc-100">{stat.value}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-white/5 overflow-hidden shadow-xl">
                  <div className="p-6 border-b border-zinc-200 dark:border-white/5 bg-zinc-50 dark:bg-zinc-950/50">
                    <h4 className="serif text-xl font-bold text-zinc-900 dark:text-zinc-100">Inventory Status</h4>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-zinc-50 dark:bg-zinc-950/30 border-b border-zinc-200 dark:border-white/5">
                          <th className="p-6 text-[10px] uppercase tracking-widest font-bold text-zinc-500">Item</th>
                          <th className="p-6 text-[10px] uppercase tracking-widest font-bold text-zinc-500">Stock Level</th>
                          <th className="p-6 text-[10px] uppercase tracking-widest font-bold text-zinc-500">Quantity</th>
                          <th className="p-6 text-[10px] uppercase tracking-widest font-bold text-zinc-500">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {products.map((product) => (
                          <tr key={product.id} className="border-b border-zinc-200 dark:border-white/5 hover:bg-zinc-50 dark:hover:bg-zinc-950/30 transition-colors">
                            <td className="p-6">
                              <div className="flex items-center gap-4">
                                <img src={product.imageUrl} className="w-10 h-10 rounded-lg object-cover border border-zinc-200 dark:border-white/5" alt="" referrerPolicy="no-referrer" loading="lazy" />
                                <span className="font-bold text-zinc-900 dark:text-zinc-100 text-sm">{product.name}</span>
                              </div>
                            </td>
                            <td className="p-6 w-1/3">
                              <div className="space-y-2">
                                <div className="h-2 bg-zinc-100 dark:bg-zinc-950 rounded-full overflow-hidden border border-zinc-200 dark:border-white/5">
                                  <motion.div 
                                    initial={{ width: 0 }}
                                    animate={{ width: `${Math.min(100, (product.stockQuantity / 10) * 100)}%` }}
                                    className={cn(
                                      "h-full transition-all",
                                      product.stockQuantity > 5 ? "bg-success" : product.stockQuantity > 0 ? "bg-accent" : "bg-red-500"
                                    )}
                                  />
                                </div>
                                <div className="flex justify-between text-[8px] uppercase tracking-widest font-bold text-zinc-400 dark:text-zinc-600">
                                  <span>0</span>
                                  <span>10+</span>
                                </div>
                              </div>
                            </td>
                            <td className="p-6">
                              <div className="flex items-center gap-3">
                                <button 
                                  onClick={() => updateStockQuantity(product.id, product.stockQuantity - 1)}
                                  className="w-8 h-8 rounded-lg bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-white/5 flex items-center justify-center text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
                                >
                                  -
                                </button>
                                <span className="w-8 text-center font-bold text-zinc-900 dark:text-zinc-100">{product.stockQuantity}</span>
                                <button 
                                  onClick={() => updateStockQuantity(product.id, product.stockQuantity + 1)}
                                  className="w-8 h-8 rounded-lg bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-white/5 flex items-center justify-center text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
                                >
                                  +
                                </button>
                              </div>
                            </td>
                            <td className="p-6">
                              <div className="flex items-center gap-2">
                                <div className={cn(
                                  "w-2 h-2 rounded-full",
                                  product.stockQuantity > 5 ? "bg-success" : product.stockQuantity > 0 ? "bg-accent" : "bg-red-500"
                                )} />
                                <span className={cn(
                                  "text-[10px] font-bold uppercase tracking-widest",
                                  product.stockQuantity > 5 ? "text-success" : product.stockQuantity > 0 ? "text-accent" : "text-red-500"
                                )}>
                                  {product.stockQuantity > 5 ? 'Healthy' : product.stockQuantity > 0 ? 'Low Stock' : 'Out of Stock'}
                                </span>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'orders' && (
              <div className="space-y-8">
                <div className="flex justify-between items-center">
                  <h3 className="serif text-3xl font-bold text-zinc-900 dark:text-zinc-100">Customer <span className="text-primary italic">Orders</span></h3>
                  <div className="flex gap-4">
                    <div className="bg-white dark:bg-zinc-900 px-6 py-3 rounded-xl border border-zinc-200 dark:border-white/5 shadow-sm">
                      <p className="text-[10px] uppercase tracking-widest font-bold text-zinc-500 mb-1">Total Orders</p>
                      <p className="text-xl font-bold text-zinc-900 dark:text-zinc-100">{orders.length}</p>
                    </div>
                    <div className="bg-white dark:bg-zinc-900 px-6 py-3 rounded-xl border border-zinc-200 dark:border-white/5 shadow-sm">
                      <p className="text-[10px] uppercase tracking-widest font-bold text-zinc-500 mb-1">Pending</p>
                      <p className="text-xl font-bold text-primary">{orders.filter(o => o.status === 'pending').length}</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-6">
                  {orders.map((order) => (
                    <div key={order.id} className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-white/5 shadow-xl overflow-hidden group">
                      <div className="p-8 flex flex-col lg:flex-row gap-8">
                        <div className="lg:w-1/3 space-y-6">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] uppercase tracking-widest font-bold text-zinc-500">Order #{order.id.slice(-6)}</span>
                            <select 
                              value={order.status}
                              onChange={(e) => updateOrderStatus(order.id, e.target.value as Order['status'])}
                              className={cn(
                                "px-4 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest border outline-none transition-all",
                                order.status === 'pending' && "bg-amber-500/10 text-amber-500 border-amber-500/20",
                                order.status === 'processing' && "bg-blue-500/10 text-blue-500 border-blue-500/20",
                                order.status === 'shipped' && "bg-indigo-500/10 text-indigo-500 border-indigo-500/20",
                                order.status === 'delivered' && "bg-success/10 text-success border-success/20",
                                order.status === 'cancelled' && "bg-red-500/10 text-red-500 border-red-500/20"
                              )}
                            >
                              <option value="pending">Pending</option>
                              <option value="processing">Processing</option>
                              <option value="shipped">Shipped</option>
                              <option value="delivered">Delivered</option>
                              <option value="cancelled">Cancelled</option>
                            </select>
                          </div>

                          <div className="space-y-4">
                            <div>
                              <h4 className="text-[10px] uppercase tracking-widest font-bold text-zinc-500 mb-1">Customer</h4>
                              <p className="font-bold text-zinc-900 dark:text-zinc-100">{order.customer.name}</p>
                              <p className="text-sm text-zinc-500">{order.customer.email}</p>
                              <p className="text-sm text-zinc-500">{order.customer.phone}</p>
                            </div>
                            <div>
                              <h4 className="text-[10px] uppercase tracking-widest font-bold text-zinc-500 mb-1">Shipping Method</h4>
                              <div className="flex items-center gap-2 mb-4">
                                {order.customer.shippingMethod === 'pickup' ? (
                                  <div className="flex items-center gap-2 px-3 py-1 bg-primary/10 text-primary rounded-full border border-primary/20">
                                    <MapPin size={12} />
                                    <span className="text-[10px] font-bold uppercase tracking-widest">Pickup</span>
                                  </div>
                                ) : (
                                  <div className="flex items-center gap-2 px-3 py-1 bg-accent/10 text-accent rounded-full border border-accent/20">
                                    <Truck size={12} />
                                    <span className="text-[10px] font-bold uppercase tracking-widest">Delivery</span>
                                  </div>
                                )}
                              </div>
                              
                              {order.customer.shippingMethod === 'delivery' && (
                                <>
                                  <h4 className="text-[10px] uppercase tracking-widest font-bold text-zinc-500 mb-1">Shipping Address</h4>
                                  <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
                                    {order.customer.address}<br />
                                    {order.customer.city}, {order.customer.destination}
                                  </p>
                                </>
                              )}
                              {order.customer.shippingMethod === 'pickup' && (
                                <p className="text-xs text-zinc-500 italic">Customer will pick up from Ruiru Bypass point.</p>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              <span className={cn(
                                "px-2 py-0.5 rounded text-[8px] font-bold uppercase tracking-widest",
                                order.customer.isGuest ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-500" : "bg-primary/10 text-primary"
                              )}>
                                {order.customer.isGuest ? 'Guest Order' : 'Registered User'}
                              </span>
                              <span className="text-[8px] text-zinc-400 font-bold uppercase tracking-widest">
                                {order.createdAt?.toDate().toLocaleDateString()}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="lg:w-2/3 flex flex-col">
                          <div className="flex-grow space-y-4">
                            <h4 className="text-[10px] uppercase tracking-widest font-bold text-zinc-500 mb-2">Order Items</h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              {order.items.map((item, idx) => (
                                <div key={idx} className="flex gap-4 p-4 bg-zinc-50 dark:bg-zinc-950/50 rounded-2xl border border-zinc-200 dark:border-white/5">
                                  <div className="w-12 h-16 bg-zinc-200 dark:bg-zinc-800 rounded-lg overflow-hidden flex-shrink-0">
                                    {/* Note: We don't store imageUrl in order items to save space, but we could if needed */}
                                    <div className="w-full h-full flex items-center justify-center text-zinc-400">
                                      <Package size={20} />
                                    </div>
                                  </div>
                                  <div>
                                    <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">{item.name}</p>
                                    <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">Size {item.size} • Qty {item.quantity}</p>
                                    <p className="text-xs font-bold text-primary mt-1">KSh {item.price.toLocaleString()}</p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>

                          <div className="mt-8 pt-8 border-t border-zinc-200 dark:border-white/5 flex justify-between items-center">
                            <div>
                              <p className="text-[10px] uppercase tracking-widest font-bold text-zinc-500">Total Amount</p>
                              <p className="serif text-3xl font-bold text-primary">KSh {order.total.toLocaleString()}</p>
                            </div>
                            <button 
                              onClick={() => {
                                // Logic to print invoice or view details
                                toast.success('Invoice generation coming soon!');
                              }}
                              className="px-6 py-3 bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 rounded-xl text-[10px] uppercase tracking-widest font-bold hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-all border border-zinc-200 dark:border-white/5"
                            >
                              View Details
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}

                  {orders.length === 0 && (
                    <div className="py-32 text-center space-y-6 bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-white/5 shadow-xl">
                      <div className="w-20 h-20 bg-zinc-100 dark:bg-zinc-800 rounded-full flex items-center justify-center text-zinc-400 mx-auto">
                        <ShoppingBag size={32} />
                      </div>
                      <div>
                        <h4 className="serif text-2xl font-bold text-zinc-900 dark:text-zinc-100">No orders yet</h4>
                        <p className="text-zinc-500 serif italic">Orders will appear here once customers start checking out.</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'messages' && (
              <div className="grid grid-cols-1 gap-6 max-w-4xl mx-auto">
                {messages.length === 0 ? (
                  <div className="bg-white dark:bg-zinc-900 p-20 rounded-2xl border border-zinc-200 dark:border-white/5 text-center space-y-4 shadow-xl">
                    <div className="w-20 h-20 bg-zinc-50 dark:bg-zinc-950 rounded-full flex items-center justify-center mx-auto text-zinc-300 dark:text-zinc-700 border border-zinc-200 dark:border-white/5">
                      <Mail size={40} />
                    </div>
                    <p className="text-zinc-500 serif italic text-2xl">Your inbox is currently empty.</p>
                  </div>
                ) : (
                  messages.map((msg) => (
                    <motion.div 
                      layout
                      key={msg.id}
                      className={cn(
                        "bg-white dark:bg-zinc-900 p-8 rounded-2xl border transition-all group shadow-lg",
                        msg.status === 'unresolved' ? "border-primary/30 bg-white dark:bg-zinc-900/80" : "border-zinc-200 dark:border-white/5 opacity-80"
                      )}
                    >
                      <div className="flex justify-between items-start mb-8">
                        <div className="flex items-center gap-5">
                          <div className={cn(
                            "w-14 h-14 rounded-2xl flex items-center justify-center border transition-colors",
                            msg.status === 'unresolved' ? "bg-primary/10 text-primary border-primary/20" : "bg-zinc-50 dark:bg-zinc-950 text-zinc-400 dark:text-zinc-600 border-zinc-200 dark:border-white/5"
                          )}>
                            <Mail size={24} />
                          </div>
                          <div>
                            <div className="flex items-center gap-3 mb-1">
                              <h4 className="serif text-2xl font-bold text-zinc-900 dark:text-zinc-100">{msg.name}</h4>
                              {msg.status === 'unresolved' && (
                                <span className="px-2 py-0.5 bg-primary text-white text-[8px] font-bold rounded uppercase tracking-widest">New</span>
                              )}
                            </div>
                            <p className="text-[10px] uppercase tracking-widest font-bold text-zinc-500">{msg.email} • {msg.createdAt?.toDate().toLocaleDateString()}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <button 
                            onClick={() => toggleMessageStatus(msg.id, msg.status)}
                            className={cn(
                              "px-5 py-2.5 rounded-xl text-[10px] uppercase tracking-widest font-bold border transition-all flex items-center gap-2",
                              msg.status === 'resolved' 
                                ? "bg-success/10 text-success border-success/20 hover:bg-success/20" 
                                : "bg-zinc-50 dark:bg-zinc-950 text-zinc-500 dark:text-zinc-400 border-zinc-200 dark:border-white/5 hover:border-primary/50 hover:text-primary"
                            )}
                          >
                            {msg.status === 'resolved' ? <CheckCircle2 size={14} /> : null}
                            {msg.status === 'resolved' ? 'Resolved' : 'Mark Resolved'}
                          </button>
                          <button 
                            onClick={() => deleteMessage(msg.id)}
                            className="p-2.5 text-zinc-400 hover:text-red-500 transition-colors bg-zinc-50 dark:bg-zinc-950 rounded-xl border border-zinc-200 dark:border-white/5"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </div>
                      <div className="bg-zinc-50 dark:bg-zinc-950 p-8 rounded-2xl border border-zinc-200 dark:border-white/5 relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-1 h-full bg-primary/30" />
                        <p className="text-[10px] uppercase tracking-widest font-bold text-primary mb-4 flex items-center gap-2">
                          <Tag size={12} />
                          {msg.subject}
                        </p>
                        <p className="text-zinc-700 dark:text-zinc-300 leading-relaxed text-lg italic font-light">"{msg.message}"</p>
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteConfirm && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-zinc-950/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-zinc-900 rounded-3xl p-8 max-w-md w-full border border-zinc-200 dark:border-white/10 shadow-2xl space-y-6"
            >
              <div className="w-16 h-16 bg-red-500/10 rounded-2xl flex items-center justify-center text-red-500 mx-auto">
                <Trash2 size={32} />
              </div>
              <div className="text-center space-y-2">
                <h3 className="serif text-2xl font-bold text-zinc-900 dark:text-zinc-100">Confirm Removal</h3>
                <p className="text-zinc-500 text-sm">
                  Are you sure you want to remove this {deleteConfirm.type}? This action cannot be undone.
                </p>
              </div>
              <div className="flex gap-4">
                <button
                  onClick={() => setDeleteConfirm(null)}
                  className="flex-1 py-4 bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 rounded-xl text-[10px] uppercase tracking-widest font-bold hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDelete}
                  className="flex-1 py-4 bg-red-500 text-white rounded-xl text-[10px] uppercase tracking-widest font-bold hover:bg-red-600 transition-all shadow-lg shadow-red-500/20"
                >
                  Confirm Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const ProtectedRoute = ({ 
  user, 
  isAdmin, 
  loading, 
  children 
}: { 
  user: User | null; 
  isAdmin: boolean; 
  loading: boolean; 
  children: React.ReactNode 
}) => {
  if (loading) return (
    <div className="h-screen flex items-center justify-center bg-zinc-950">
      <Loader2 className="animate-spin text-primary" size={48} />
    </div>
  );
  
  if (!user || !isAdmin) {
    return <Navigate to="/" replace />;
  }
  
  return <>{children}</>;
};

// --- Main App ---

export default function App() {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    return (localStorage.getItem('biggies_theme') as 'light' | 'dark') || 'dark';
  });
  const [cart, setCart] = useState<CartItem[]>(() => {
    const saved = localStorage.getItem('biggies_cart');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('biggies_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('biggies_theme', theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item => 
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const removeFromCart = (id: string) => {
    setCart(prev => prev.filter(item => item.id !== id));
  };

  const updateQuantity = (id: string, quantity: number) => {
    if (quantity < 1) return;
    setCart(prev => prev.map(item => 
      item.id === id ? { ...item, quantity } : item
    ));
  };

  useEffect(() => {
    let userUnsubscribe: (() => void) | null = null;

    const authUnsubscribe = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      
      if (u) {
        // Connection test
        getDocFromServer(doc(db, 'test', 'connection')).catch(err => {
          if (err.message.includes('the client is offline')) {
            console.error("Firebase configuration error: client is offline");
          }
        });

        // Create/Update user profile
        const userRef = doc(db, 'users', u.uid);
        try {
          const userSnap = await getDoc(userRef);
          if (!userSnap.exists()) {
            await setDoc(userRef, {
              uid: u.uid,
              email: u.email,
              displayName: u.displayName,
              photoURL: u.photoURL,
              role: u.email === ADMIN_EMAIL ? 'admin' : 'customer',
              createdAt: serverTimestamp()
            });
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `users/${u.uid}`);
        }

        // Real-time role tracking
        userUnsubscribe = onSnapshot(userRef, (docSnap) => {
          if (docSnap.exists()) {
            const userData = docSnap.data();
            setIsAdmin(userData.role === 'admin' || u.email === ADMIN_EMAIL);
          } else {
            setIsAdmin(u.email === ADMIN_EMAIL);
          }
          setLoading(false);
        }, (error) => {
          handleFirestoreError(error, OperationType.GET, `users/${u.uid}`);
          setIsAdmin(u.email === ADMIN_EMAIL);
          setLoading(false);
        });
      } else {
        setIsAdmin(false);
        setLoading(false);
        if (userUnsubscribe) {
          userUnsubscribe();
          userUnsubscribe = null;
        }
      }
    });

    return () => {
      authUnsubscribe();
      if (userUnsubscribe) userUnsubscribe();
    };
  }, []);

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-zinc-950">
        <Loader2 className="animate-spin text-primary" size={48} />
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <Toaster position="bottom-right" />
      <div className="min-h-screen flex flex-col bg-[#fcfaf7] dark:bg-zinc-950 transition-colors duration-300">
        <Navbar 
          user={user} 
          isAdmin={isAdmin} 
          cartCount={cart.reduce((acc, item) => acc + item.quantity, 0)} 
          theme={theme}
          toggleTheme={toggleTheme}
          setIsAdminPanelOpen={(open) => {
            if (open) navigate('/admin');
          }}
        />
        <main className="flex-grow">
          <AnimatePresence mode="wait">
            <Routes>
              <Route path="/" element={<Storefront addToCart={addToCart} />} />
              <Route path="/product/:id" element={<ProductDetail addToCart={addToCart} />} />
              <Route path="/about" element={<About />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/cart" element={<Cart cart={cart} removeFromCart={removeFromCart} updateQuantity={updateQuantity} />} />
              <Route path="/checkout" element={<Checkout cart={cart} user={user} clearCart={() => setCart([])} />} />
              <Route path="/privacy" element={<PrivacyPolicy />} />
              <Route path="/terms" element={<TermsOfService />} />
              <Route 
                path="/admin" 
                element={
                  <ProtectedRoute user={user} isAdmin={isAdmin} loading={loading}>
                    <div className="pt-20">
                      <AdminPanel 
                        isAdmin={isAdmin} 
                      />
                    </div>
                  </ProtectedRoute>
                } 
              />
            </Routes>
          </AnimatePresence>
        </main>
        <footer className="bg-zinc-900 border-t border-white/5 py-20 px-8">
            <div className="max-w-7xl mx-auto">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-16 mb-20">
                <div className="md:col-span-2 space-y-8">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center text-white shadow-lg">
                      <ShoppingBag size={24} />
                    </div>
                    <span className="serif text-3xl font-bold text-zinc-100 tracking-tight">Biggies <span className="text-primary italic">Thrift</span></span>
                  </div>
                  <p className="text-zinc-500 serif italic text-lg max-w-sm">"Curating unique, sustainable fashion for the fashion-forward thrifter who appreciates the story behind every piece."</p>
                  <div className="flex gap-6">
                    <a href="https://instagram.com/biggies_thrift" target="_blank" rel="noopener noreferrer" className="p-3 bg-white/5 rounded-xl text-zinc-500 hover:text-primary hover:bg-primary/10 transition-all group">
                      <Instagram size={20} className="group-hover:scale-110 transition-transform" />
                    </a>
                    <a href="https://twitter.com/biggies_thrift" target="_blank" rel="noopener noreferrer" className="p-3 bg-white/5 rounded-xl text-zinc-500 hover:text-primary hover:bg-primary/10 transition-all group">
                      <Twitter size={20} className="group-hover:scale-110 transition-transform" />
                    </a>
                    <a href="https://facebook.com/biggies_thrift" target="_blank" rel="noopener noreferrer" className="p-3 bg-white/5 rounded-xl text-zinc-500 hover:text-primary hover:bg-primary/10 transition-all group">
                      <Facebook size={20} className="group-hover:scale-110 transition-transform" />
                    </a>
                  </div>
                </div>
                
                <div className="space-y-6">
                  <h4 className="text-[10px] uppercase tracking-[0.3em] font-bold text-primary">Shop</h4>
                  <ul className="space-y-4 text-sm font-medium text-zinc-500">
                    <li><Link to="/" className="hover:text-primary transition-colors">All Collections</Link></li>
                    <li><Link to="/?category=Pants" className="hover:text-primary transition-colors">Pants</Link></li>
                    <li><Link to="/?category=Tops" className="hover:text-primary transition-colors">Tops</Link></li>
                    <li><Link to="/?category=Footwear" className="hover:text-primary transition-colors">Footwear</Link></li>
                  </ul>
                </div>
                
                <div className="space-y-6">
                  <h4 className="text-[10px] uppercase tracking-[0.3em] font-bold text-primary">Company</h4>
                  <ul className="space-y-4 text-sm font-medium text-zinc-500">
                    <li><Link to="/about" className="hover:text-primary transition-colors">Our Story</Link></li>
                    <li><Link to="/contact" className="hover:text-primary transition-colors">Contact Us</Link></li>
                    <li><Link to="/privacy" className="hover:text-primary transition-colors">Privacy Policy</Link></li>
                    <li><Link to="/terms" className="hover:text-primary transition-colors">Terms of Service</Link></li>
                  </ul>
                </div>
              </div>
              
              <div className="pt-12 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-6">
                <div className="flex flex-col md:flex-row items-center gap-6">
                  <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-zinc-500">© 2026 Biggies Thrift Store • Ruiru, Kenya</p>
                  {isAdmin && (
                    <button 
                      onClick={() => navigate('/admin')}
                      className="flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] font-bold text-zinc-600 hover:text-primary transition-colors"
                    >
                      <LayoutDashboard size={12} />
                      Admin Access
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase tracking-[0.2em] font-bold text-zinc-700">Sustainable Fashion for a Better Future</span>
                </div>
              </div>
            </div>
          </footer>
        </div>
      </ErrorBoundary>
    );
}
