package shapes

import "fmt"

type Stats struct{}

func (s Stats) Sum(values []int) int {
	total := 0
	for _, v := range values {
		total = Add(total, v)
	}
	return total
}

func (s Stats) SumOfSquares(values []int) int {
	squares := make([]int, len(values))
	for i, v := range values {
		squares[i] = Square(v)
	}
	return s.Sum(squares)
}

func Report(values []int) string {
	stats := Stats{}
	return fmt.Sprintf("%d %d", stats.Sum(values), stats.SumOfSquares(values))
}
