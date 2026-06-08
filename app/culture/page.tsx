'use client';

import { useEffect, useState } from 'react';
import { supabase, CultureArticle } from '@/lib/supabase';
import Link from 'next/link';
import { Clock } from 'lucide-react';

const CATEGORY_STYLES: Record<string, { badge: string; dot: string }> = {
  family:  { badge: 'bg-rose-100 text-rose-700',    dot: 'bg-rose-400' },
  culture: { badge: 'bg-amber-100 text-amber-700',   dot: 'bg-amber-400' },
  faith:   { badge: 'bg-sky-100 text-sky-700',       dot: 'bg-sky-400' },
  sport:   { badge: 'bg-green-100 text-green-700',   dot: 'bg-green-500' },
  customs: { badge: 'bg-orange-100 text-orange-700', dot: 'bg-orange-400' },
};

export default function CulturePage() {
  const [articles, setArticles] = useState<CultureArticle[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from('culture_articles')
      .select('*')
      .eq('is_published', true)
      .order('created_at')
      .then(({ data }) => {
        if (data) setArticles(data);
        setLoading(false);
      });
  }, []);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="font-serif text-2xl font-bold">Culture Corner</h1>
        <p className="text-muted-foreground text-sm mt-1">Short reads on Fijian life, customs, and values.</p>
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map(i => <div key={i} className="h-52 bg-muted rounded-2xl animate-pulse" />)}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {articles.map((article) => {
            const style = CATEGORY_STYLES[article.category] ?? { badge: 'bg-muted text-muted-foreground', dot: 'bg-muted-foreground' };
            return (
              <Link key={article.id} href={`/culture/${article.slug}`}>
                <div className="group bg-white border border-border rounded-2xl overflow-hidden shadow-sm card-hover animate-fade-in">
                  <div className="h-40 overflow-hidden">
                    <img
                      src={article.image_url
                        ? `${article.image_url}?auto=compress&cs=tinysrgb&w=600&h=280&fit=crop`
                        : 'https://images.pexels.com/photos/1320684/pexels-photo-1320684.jpeg?auto=compress&cs=tinysrgb&w=600&h=280&fit=crop'}
                      alt={article.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>

                  <div className="p-4">
                    <div className="flex items-center gap-2 mb-2.5">
                      <span className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full ${style.badge}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
                        {article.category}
                      </span>
                      <span className="flex items-center gap-1 text-xs text-muted-foreground ml-auto">
                        <Clock className="w-3 h-3" />
                        {article.reading_time_minutes} min
                      </span>
                    </div>
                    <h2 className="font-semibold text-sm leading-snug mb-1.5">{article.title}</h2>
                    <p className="text-muted-foreground text-xs leading-relaxed line-clamp-2">{article.excerpt}</p>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
