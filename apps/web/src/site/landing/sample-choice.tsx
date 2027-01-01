import type { SampleName } from '@proofofcalm/app/lib/sample';

// The three buttons that change the sample, without a script: radio buttons, so the browser gives them one Tab
// stop, the arrow keys and the choice a reader made before a reload. What they show is a rule in src/next.css. They look as
// `Choice` of packages/ui does, and a browser that lacks `:has()` and shows all three samples gets no buttons.

/** The sample that shows first. */
const FIRST: SampleName = 'threeYears';

const OPTION =
  'relative -mt-[1.25px] -ml-[1.25px] flex min-h-[calc(var(--target)+1.25px)] w-min min-w-[calc(var(--target)+1.25px)] flex-auto cursor-pointer items-center justify-center wrap-break-word border-ink border-t-[1.25px] border-l-[1.25px] px-2.5 py-1 text-center font-medium text-body text-ink not-has-checked:hover:bg-wash has-checked:bg-ink has-checked:font-semibold has-checked:text-on-ink has-focus-visible:outline-(length:--focus-width) has-focus-visible:-outline-offset-5 has-focus-visible:outline-solid has-focus-visible:outline-focus has-focus-visible:has-checked:outline-on-ink max-[23.1875rem]:px-1.5 max-[23.1875rem]:text-small';

type SampleChoiceProps = {
  label: string;
  options: readonly { readonly value: SampleName; readonly label: string }[];
};

export function SampleChoice({ label, options }: SampleChoiceProps) {
  return (
    <fieldset className="mt-5 hidden min-w-0 supports-[selector(:has(*))]:block print:hidden">
      <legend className="pb-1.25 font-semibold text-ink text-small">{label}</legend>
      <div className="flex flex-wrap overflow-hidden rounded-control border-[1.25px] border-ink">
        {options.map((option) => (
          <label key={option.value} className={OPTION}>
            <input
              type="radio"
              name="sample"
              id={`sample-${option.value}`}
              defaultChecked={option.value === FIRST}
              className="absolute inset-0 cursor-pointer appearance-none opacity-0"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
