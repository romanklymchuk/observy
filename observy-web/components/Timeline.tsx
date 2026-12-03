import { Moment } from "@/types/moment";
import MomentCard from "./MomentCard";

type Props = {
  moments: Moment[];
};

export default function Timeline({ moments }: Props) {
  return (
    <div className="mt-10 space-y-6">
      {moments.map((moment) => (
        <MomentCard
          key={moment.id}
          moment={moment}
        />
      ))}
    </div>
  );
}