import type {ReactNode} from 'react';
import Layout from '@theme/Layout';
import Hero from '@site/src/components/home/Hero';
import Evolution from '@site/src/components/home/Evolution';
import {
  Basics,
  BlogPicks,
  Foundation,
  Join,
  Milestones,
  Pricing,
  Stats,
  Story,
  Why,
} from '@site/src/components/home/Sections';

export default function Home(): ReactNode {
  return (
    <Layout
      title="Body mechanics for runners finding their way back"
      description="I ran Chicago in 3:17, then couldn’t run a mile without pain. The drills, the data and the body mechanics that got me back on the road, for runners and ex-runners rebuilding after injury.">
      <main>
        <Hero />
        <Stats />
        <Why />
        <Evolution />
        <Basics />
        <Foundation />
        <Story />
        <Milestones />
        <Pricing />
        <BlogPicks />
        <Join />
      </main>
    </Layout>
  );
}
