import { cva, type VariantProps } from 'class-variance-authority';

export const button = cva(
	'font-semibold border-none rounded-xl text-white cursor-pointer transition-transform duration-150 tracking-wide',
	{
		variants: {
			intent: {
				ai: 'bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-500',
				local: 'bg-gradient-to-r from-green-600 to-green-700 hover:from-green-500',
				online: 'bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-500',
				primary: 'bg-gradient-to-r from-blue-500 to-indigo-600',
				ghost: 'bg-white/10 border border-white/20',
			},
			size: {
				sm: 'text-sm py-2 px-4',
				md: 'text-base py-3 px-6',
				lg: 'text-lg py-4 px-8',
			},
		},
		defaultVariants: { intent: 'primary', size: 'md' },
	},
);

export type ButtonVariants = VariantProps<typeof button>;

export const overlay = cva('absolute inset-0 flex items-center justify-center backdrop-blur-sm', {
	variants: {
		variant: {
			dark: 'bg-black/80',
			medium: 'bg-black/60',
			light: 'bg-black/40',
		},
	},
	defaultVariants: { variant: 'dark' },
});

export const panel = cva('text-center rounded-3xl border border-white/10 shadow-2xl', {
	variants: {
		size: {
			sm: 'p-6',
			md: 'p-10 min-w-[380px]',
			lg: 'p-14 min-w-[440px]',
		},
		variant: {
			dark: 'bg-white/[0.04]',
			medium: 'bg-white/[0.06]',
		},
	},
	defaultVariants: { size: 'md', variant: 'dark' },
});

export const scoreboard = cva(
	'absolute top-6 left-1/2 -translate-x-1/2 flex items-center gap-8 z-50 bg-black/70 px-8 py-2 rounded-2xl border border-white/10 backdrop-blur-xl',
);

export const scoreNum = cva('text-4xl font-extrabold tabular-nums', {
	variants: { side: { p1: 'text-red-500', p2: 'text-blue-500' } },
});

export const title = cva('font-extrabold mb-1 tracking-tight', {
	variants: {
		size: {
			md: 'text-4xl',
			lg: 'text-5xl',
		},
	},
	defaultVariants: { size: 'lg' },
});
