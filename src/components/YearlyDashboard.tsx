import { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  CircularProgress,
  Stack,
  IconButton,
} from '@mui/material';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import { styled } from '@mui/material/styles';
import { ChevronLeft, ChevronRight } from '@mui/icons-material';
import { 
  collection, 
  query, 
  where, 
  getDocs,
  Timestamp 
} from 'firebase/firestore';
import { db } from '../firebaseconfig';
import { type HandlingSession, sampleUsers, sampleAnimals } from '../../firestore-schema';

const MetricCard = styled(Card)(() => ({
  borderRadius: 16,
  boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
  transition: 'transform 0.2s ease-in-out, box-shadow 0.2s ease-in-out',
  '&:hover': {
    transform: 'translateY(-2px)',
    boxShadow: '0 8px 25px rgba(0,0,0,0.12)',
  },
}));

interface AnimalCategoryStats {
  category: string;
  totalSessions: number;
  animals: Array<{ name: string; species: string; sessions: number }>;
}

interface HandlerYearlyStats {
  initials: string;
  fullName: string;
  totalSessions: number;
  programSessions: Record<string, number>; // program name -> count
}

interface YearlyMetrics {
  year: number;
  totalUses: number;
  totalPublicContact: number;
  totalTimeInProgram: number; // in minutes
  socialVsProgram: { social: number; program: number };
  percentDaysUsed: number;
  animalCategories: AnimalCategoryStats[];
  handlerStats: HandlerYearlyStats[];
}

const YearlyDashboard: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState<YearlyMetrics | null>(null);
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());

  useEffect(() => {
    fetchYearlyData();
  }, [currentYear]);

  const categorizeAnimal = (species: string): string => {
    const lowerSpecies = species.toLowerCase();
    
    if (lowerSpecies.includes('tenrec') || lowerSpecies.includes('ferret')) {
      return 'Mammals';
    }
    if (lowerSpecies.includes('tarantula')) {
      return 'Tarantulas';
    }
    if (lowerSpecies.includes('millipede') || lowerSpecies.includes('cockroach')) {
      return 'Other Invertebrates';
    }
    if (lowerSpecies.includes('amazon') || lowerSpecies.includes('hawk')) {
      return 'Birds';
    }
    if (lowerSpecies.includes('salamander')) {
      return 'Salamanders';
    }
    if (lowerSpecies.includes('skink')) {
      return 'Blue-Tongues';
    }
    if (lowerSpecies.includes('box turtle')) {
      return 'Box Turtles';
    }
    if (lowerSpecies.includes('tortoise')) {
      return 'Tortoises';
    }
    if (lowerSpecies.includes('sand boa')) {
      return 'Sand Boas';
    }
    if (lowerSpecies.includes('ball python')) {
      return 'Ball Pythons';
    }
    if (lowerSpecies.includes('snake') || lowerSpecies.includes('chuckwalla') || lowerSpecies.includes('uromastyx')) {
      return 'Other Reptiles';
    }
    
    return 'Other';
  };

  const fetchYearlyData = async () => {
    try {
      setLoading(true);
      
      const startOfYear = new Date(currentYear, 0, 1);
      const endOfYear = new Date(currentYear, 11, 31, 23, 59, 59);
      
      // Query handling sessions for the year
      const sessionsQuery = query(
        collection(db, 'handling-sessions'),
        where('date', '>=', Timestamp.fromDate(startOfYear)),
        where('date', '<=', Timestamp.fromDate(endOfYear))
      );
      
      const sessionsSnapshot = await getDocs(sessionsQuery);
      const sessions = sessionsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as HandlingSession[];

      // Calculate basic metrics
      const totalUses = sessions.length;
      const totalPublicContact = sessions.filter(session => session.publicContact).length;
      
      // Calculate total time in program
      const totalTimeInProgram = sessions.reduce((total, session) => {
        if (session.timeIn && session.timeOut) {
          try {
            const timeIn = session.timeIn.toDate();
            const timeOut = session.timeOut.toDate();
            const durationMs = timeOut.getTime() - timeIn.getTime();
            if (durationMs > 0) {
              return total + (durationMs / (1000 * 60)); // Convert to minutes
            }
          } catch (error) {
            console.warn('Error calculating time for session:', session.id, error);
          }
        }
        return total;
      }, 0);

      // Social vs Program breakdown based on program type
      const socialSessions = sessions.filter(session => 
        session.program === "Social Time" || session.program === "ST"
      ).length;
      const programSessions = sessions.filter(session => 
        session.program && session.program !== "Social Time" && session.program !== "ST"
      ).length;
      
      const socialVsProgram = { social: socialSessions, program: programSessions };

      // Calculate percentage of days used in the year
      const daysInYear = currentYear % 4 === 0 ? 366 : 365; // Account for leap years
      const uniqueDates = new Set(sessions.map(session => 
        session.date.toDate().toDateString()
      ));
      const daysUsed = uniqueDates.size;
      const percentDaysUsed = (daysUsed / daysInYear) * 100;

      // Animal category statistics
      const categoryMap = new Map<string, Map<string, number>>();
      
      sessions.forEach(session => {
        const animal = sampleAnimals.find(a => a.id === session.animalId);
        if (animal) {
          const category = categorizeAnimal(animal.species);
          
          if (!categoryMap.has(category)) {
            categoryMap.set(category, new Map());
          }
          
          const animalKey = `${animal.name} (${animal.species})`;
          const categoryAnimals = categoryMap.get(category)!;
          categoryAnimals.set(animalKey, (categoryAnimals.get(animalKey) || 0) + 1);
        }
      });

      const animalCategories: AnimalCategoryStats[] = Array.from(categoryMap.entries()).map(([category, animalMap]) => {
        const animals = Array.from(animalMap.entries()).map(([animalInfo, sessionCount]) => {
          const [name, species] = animalInfo.split(' (');
          return {
            name,
            species: species?.replace(')', '') || '',
            sessions: sessionCount
          };
        }).sort((a, b) => b.sessions - a.sessions);

        const totalSessions = animals.reduce((sum, animal) => sum + animal.sessions, 0);

        return {
          category,
          totalSessions,
          animals
        };
      }).sort((a, b) => b.totalSessions - a.totalSessions);

      // Handler statistics
      const handlerMap = new Map<string, { totalSessions: number; programSessions: Record<string, number> }>();
      
      sessions.forEach(session => {
        const initials = session.handlerInitials;
        
        if (!handlerMap.has(initials)) {
          handlerMap.set(initials, { totalSessions: 0, programSessions: {} });
        }
        
        const handlerData = handlerMap.get(initials)!;
        handlerData.totalSessions++;
        
        if (session.program) {
          handlerData.programSessions[session.program] = (handlerData.programSessions[session.program] || 0) + 1;
        }
      });

      const handlerStats: HandlerYearlyStats[] = Array.from(handlerMap.entries()).map(([initials, data]) => {
        const user = sampleUsers.find(u => u.initials === initials);
        return {
          initials,
          fullName: user?.fullName || initials,
          totalSessions: data.totalSessions,
          programSessions: data.programSessions
        };
      }).sort((a, b) => b.totalSessions - a.totalSessions);

      // Add handlers with 0 sessions
      sampleUsers.forEach(user => {
        if (!handlerMap.has(user.initials)) {
          handlerStats.push({
            initials: user.initials,
            fullName: user.fullName,
            totalSessions: 0,
            programSessions: {}
          });
        }
      });

      setMetrics({
        year: currentYear,
        totalUses,
        totalPublicContact,
        totalTimeInProgram,
        socialVsProgram,
        percentDaysUsed,
        animalCategories,
        handlerStats: handlerStats.sort((a, b) => b.totalSessions - a.totalSessions)
      });
    } catch (error) {
      console.error('Error fetching yearly data:', error);
    } finally {
      setLoading(false);
    }
  };

  const navigateYear = (direction: 'prev' | 'next') => {
    if (direction === 'prev') {
      setCurrentYear(currentYear - 1);
    } else {
      setCurrentYear(currentYear + 1);
    }
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="50vh">
        <CircularProgress size={60} />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 0, width: '100vw', boxSizing: 'border-box' }}>
      {metrics && (
        <>
          {/* Year Navigation */}
          <Stack direction="row" alignItems="center" justifyContent="center" mb={3}>
            <IconButton onClick={() => navigateYear('prev')}>
              <ChevronLeft />
            </IconButton>
            <Typography variant="h4" sx={{ mx: 3, fontWeight: 700 }}>
              {currentYear} Summary
            </Typography>
            <IconButton onClick={() => navigateYear('next')}>
              <ChevronRight />
            </IconButton>
          </Stack>

          {/* Summary Metrics */}
          <Box sx={{ 
            display: 'grid', 
            gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: '1fr 1fr 1fr 1fr 1fr' },
            gap: 3, 
            mb: 4,
            px: 3
          }}>
            <MetricCard>
              <CardContent>
                <Typography color="text.secondary" gutterBottom variant="h6">
                  # of Uses
                </Typography>
                <Typography variant="h3" sx={{ fontWeight: 700, color: '#667eea' }}>
                  {metrics.totalUses}
                </Typography>
              </CardContent>
            </MetricCard>
            
            <MetricCard>
              <CardContent>
                <Typography color="text.secondary" gutterBottom variant="h6">
                  Public Contact
                </Typography>
                <Typography variant="h3" sx={{ fontWeight: 700, color: '#4caf50' }}>
                  {metrics.totalPublicContact}
                </Typography>
              </CardContent>
            </MetricCard>
            
            <MetricCard>
              <CardContent>
                <Typography color="text.secondary" gutterBottom variant="h6">
                  Time in Program
                </Typography>
                <Typography variant="h3" sx={{ fontWeight: 700, color: '#764ba2' }}>
                  {Math.round(metrics.totalTimeInProgram)}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  minutes
                </Typography>
              </CardContent>
            </MetricCard>
            
            <MetricCard>
              <CardContent>
                <Typography color="text.secondary" gutterBottom variant="h6">
                  % Days Used
                </Typography>
                <Typography variant="h3" sx={{ fontWeight: 700, color: '#ff9800' }}>
                  {metrics.percentDaysUsed.toFixed(1)}%
                </Typography>
              </CardContent>
            </MetricCard>
            
            <MetricCard>
              <CardContent>
                <Typography color="text.secondary" gutterBottom variant="h6">
                  Social vs Program
                </Typography>
                <Typography variant="h4" sx={{ fontWeight: 700, color: '#e91e63' }}>
                  {metrics.socialVsProgram.social} | {metrics.socialVsProgram.program}
                </Typography>
              </CardContent>
            </MetricCard>
          </Box>

          {/* Charts Section */}
          <Box sx={{ 
            display: 'grid', 
            gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' },
            gap: 3, 
            mb: 4,
            px: 3
          }}>
            {/* Animal Categories Pie Chart */}
            <MetricCard>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                  Animal Categories Usage
                </Typography>
                <ResponsiveContainer width="100%" height={350}>
                  <PieChart>
                    <Pie
                      data={metrics.animalCategories.map((category, index) => ({
                        name: category.category,
                        value: category.totalSessions,
                        color: [
                          '#667eea', '#764ba2', '#4caf50', '#ff9800', 
                          '#f44336', '#9c27b0', '#2196f3', '#00bcd4',
                          '#795548', '#607d8b'
                        ][index % 10]
                      }))}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, value, percent }) => 
                        value > 0 ? `${name}: ${value} (${(percent * 100).toFixed(0)}%)` : ''
                      }
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {metrics.animalCategories.map((_, index) => (
                        <Cell 
                          key={`cell-${index}`} 
                          fill={[
                            '#667eea', '#764ba2', '#4caf50', '#ff9800', 
                            '#f44336', '#9c27b0', '#2196f3', '#00bcd4',
                            '#795548', '#607d8b'
                          ][index % 10]} 
                        />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => [value, 'Sessions']} />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </MetricCard>

            {/* Social vs Program Comparison */}
            <MetricCard>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                  Session Types Comparison
                </Typography>
                <ResponsiveContainer width="100%" height={350}>
                  <BarChart
                    data={[
                      {
                        type: 'Session Types',
                        'Social Time': metrics.socialVsProgram.social,
                        'Program Time': metrics.socialVsProgram.program
                      }
                    ]}
                    margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="type" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="Social Time" fill="#4caf50" />
                    <Bar dataKey="Program Time" fill="#2196f3" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </MetricCard>
          </Box>

          {/* Top Handlers Activity Chart */}
          <Box sx={{ px: 3, mb: 4 }}>
            <MetricCard>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                  Handler Activity Throughout {currentYear}
                </Typography>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart
                    data={metrics.handlerStats
                      .filter(handler => handler.totalSessions > 0)
                      .slice(0, 15)
                      .map(handler => ({
                        initials: handler.initials,
                        sessions: handler.totalSessions,
                        name: handler.fullName
                      }))
                    }
                    margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="initials"
                      angle={-45}
                      textAnchor="end"
                      height={80}
                    />
                    <YAxis />
                    <Tooltip 
                      formatter={(value) => [value, 'Total Sessions']}
                      labelFormatter={(label) => {
                        const handler = metrics.handlerStats.find(h => h.initials === label);
                        return `${handler?.fullName} (${label})`;
                      }}
                    />
                    <Bar dataKey="sessions" fill="#667eea" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </MetricCard>
          </Box>

          <Box sx={{ display: 'grid', gap: 3, px: 3 }}>
            {/* Animal Categories and Handlers - Side by Side */}
            <Box sx={{ 
              display: 'grid', 
              gridTemplateColumns: { xs: '1fr', xl: '1fr 1fr' },
              gap: 3,
              width: '100%'
            }}>
              <MetricCard sx={{ width: '100%' }}>
                <CardContent>
                  <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                    What Animals Are We Using (Or Not Using) The Most?
                  </Typography>
                  <TableContainer sx={{ maxHeight: 500 }}>
                    <Table size="small" stickyHeader>
                      <TableHead>
                        <TableRow>
                          <TableCell>Category</TableCell>
                          <TableCell align="right">Total Sessions</TableCell>
                          <TableCell>Top Animals</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {metrics.animalCategories.map((category) => (
                          <TableRow key={category.category}>
                            <TableCell>
                              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                {category.category}
                              </Typography>
                            </TableCell>
                            <TableCell align="right">
                              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                {category.totalSessions}
                              </Typography>
                            </TableCell>
                            <TableCell>
                              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                                {category.animals.slice(0, 3).map((animal, index) => (
                                  <Chip
                                    key={index}
                                    label={`${animal.name} (${animal.sessions})`}
                                    size="small"
                                    variant="outlined"
                                  />
                                ))}
                                {category.animals.length > 3 && (
                                  <Chip
                                    label={`+${category.animals.length - 3} more`}
                                    size="small"
                                    variant="outlined"
                                    color="secondary"
                                  />
                                )}
                              </Box>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </CardContent>
              </MetricCard>

              <MetricCard sx={{ width: '100%' }}>
                <CardContent>
                  <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                    Animal Handlers
                  </Typography>
                  <TableContainer sx={{ maxHeight: 500 }}>
                    <Table size="small" stickyHeader>
                      <TableHead>
                        <TableRow>
                          <TableCell>Initials</TableCell>
                          <TableCell>Handler</TableCell>
                          <TableCell align="right"># of Occurrences</TableCell>
                          <TableCell>Top Programs</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {metrics.handlerStats.map((handler) => (
                          <TableRow 
                            key={handler.initials}
                            sx={{ 
                              backgroundColor: handler.totalSessions === 0 ? 'rgba(255, 193, 7, 0.1)' : 'inherit'
                            }}
                          >
                            <TableCell>
                              <Chip 
                                label={handler.initials} 
                                size="small" 
                                color={handler.totalSessions === 0 ? 'warning' : 'default'}
                              />
                            </TableCell>
                            <TableCell>
                              <Typography variant="body2">
                                {handler.fullName}
                              </Typography>
                            </TableCell>
                            <TableCell align="right">
                              <Typography 
                                variant="body2" 
                                sx={{ 
                                  fontWeight: 600,
                                  color: handler.totalSessions === 0 ? '#ff9800' : 'inherit'
                                }}
                              >
                                {handler.totalSessions}
                              </Typography>
                            </TableCell>
                            <TableCell>
                              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                                {Object.entries(handler.programSessions)
                                  .sort(([,a], [,b]) => b - a)
                                  .slice(0, 2)
                                  .map(([program, count]) => (
                                    <Chip
                                      key={program}
                                      label={`${program} (${count})`}
                                      size="small"
                                      variant="outlined"
                                    />
                                  ))}
                              </Box>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </CardContent>
              </MetricCard>
            </Box>
          </Box>
        </>
      )}
    </Box>
  );
};

export default YearlyDashboard;