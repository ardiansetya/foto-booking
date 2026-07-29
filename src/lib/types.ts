export interface Package {
  id: string;
  name: string;
  slug: string;
  description: string;
  people: string;
  duration: string;
  photos: string;
  includes: string[];
  price?: number;
}

export interface Testimonial {
  id: string;
  name: string;
  university: string;
  quote: string;
  package: string;
}

export interface FAQ {
  id: string;
  question: string;
  answer: string;
}
