'use client';

import { useEffect, useState } from 'react';
import { supabase, CultureArticle } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Clock } from 'lucide-react';
import Link from 'next/link';

const CATEGORY_STYLES: Record<string, string> = {
  family:  'bg-rose-100 text-rose-700',
  culture: 'bg-amber-100 text-amber-700',
  faith:   'bg-sky-100 text-sky-700',
  sport:   'bg-green-100 text-green-700',
  customs: 'bg-orange-100 text-orange-700',
};

export default function ArticlePage({ params }: { params: { slug: string } }) {
  const [article, setArticle] = useState<CultureArticle | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from('culture_articles')
      .select('*')
      .eq('slug', params.slug)
      .single()
      .then(({ data }) => {
        setArticle(data);
        setLoading(false);
      });
  }, [params.slug]);

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;
  }

  if (!article) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Article not found.</p>
        <Link href="/culture"><Button variant="outline" className="mt-4">Back to Culture</Button></Link>
      </div>
    );
  }

  const badgeStyle = CATEGORY_STYLES[article.category] ?? 'bg-muted text-muted-foreground';

  return (
    <div className="max-w-2xl mx-auto animate-fade-in">
      <Link href="/culture">
        <Button variant="ghost" size="sm" className="mb-6 gap-2 -ml-2">
          <ArrowLeft className="w-4 h-4" />
          Culture Corner
        </Button>
      </Link>

      {article.image_url && (
        <div className="h-56 rounded-2xl overflow-hidden mb-6 shadow-md">
          <img
            src={`${article.image_url}?auto=compress&cs=tinysrgb&w=900&h=400&fit=crop`}
            alt={article.title}
            className="w-full h-full object-cover"
          />
        </div>
      )}

      <div className="flex items-center gap-3 mb-4">
        <span className={`text-xs font-medium px-2.5 py-1 rounded-full capitalize ${badgeStyle}`}>
          {article.category}
        </span>
        <span className="flex items-center gap-1 text-xs text-muted-foreground">
          <Clock className="w-3 h-3" />
          {article.reading_time_minutes} min read
        </span>
      </div>

      <h1 className="font-serif text-2xl font-bold mb-2">{article.title}</h1>
      {article.excerpt && (
        <p className="text-muted-foreground mb-5 text-base leading-relaxed">{article.excerpt}</p>
      )}
      <div className="h-px bg-border mb-6" />

      <div className="prose prose-sm max-w-none">
        {article.content.split('\n\n').map((para, i) => {
          if (para.startsWith('- ') || para.includes('\n- ')) {
            const items = para.split('\n').filter(l => l.startsWith('- '));
            const intro = para.split('\n').filter(l => !l.startsWith('- '))[0];
            return (
              <div key={i} className="mb-4">
                {intro && <p className="text-foreground leading-relaxed mb-2 text-sm">{intro}</p>}
                <ul className="space-y-1">
                  {items.map((item, j) => (
                    <li key={j} className="flex gap-2 text-sm text-muted-foreground">
                      <span className="text-primary mt-1 shrink-0">•</span>
                      <span>{item.replace('- ', '')}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          }
          return (
            <p key={i} className="text-foreground leading-relaxed mb-4 text-sm">
              {para}
            </p>
          );
        })}
      </div>
    </div>
  );
}
