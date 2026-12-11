from app.math import add, square


class Stats:
    def sum(self, values: list[int]) -> int:
        total = 0
        for value in values:
            total = add(total, value)
        return total

    def sum_of_squares(self, values: list[int]) -> int:
        return self.sum([square(v) for v in values])


def report(values: list[int]) -> str:
    stats = Stats()
    return f"{stats.sum(values)} {stats.sum_of_squares(values)}"
