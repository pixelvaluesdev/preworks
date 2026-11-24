import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  FlatList,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { FONTSIZE, HEIGHT, WIDTH } from '../../utils/responsive';
import { FONT } from '../../theme/fonts';
import Colors from '../../constants/colors';
import SearchHeader from '../../components/SearchHeader';
import ToggleTabs from '../../components/ProfessionalUI/ToggleTabs';
import ProjectCard from '../../components/ProfessionalUI/ProjectCard';
import ApiManager, { IMG_URL } from '../../apis/ApiManager';
import { useDispatch, useSelector } from 'react-redux';
import { useBackExit } from '../../hooks/useBackExit';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import moment from 'moment';
import ScreenWrapper from '../../utils/screenWrapper';
import useCheckLogin from '../../hooks/useCheckLogin';
import LoadingImage from '../../components/LoadingImage';
import { setNotifications } from '../../redux/slices/notificationSlice';
import LocationIcon from '../../assets/svgs/LocationIcon.svg';
import DownArrow from '../../assets/svgs/downArrow.svg';
import { useCitySearch } from '../../hooks/useCitySearch';

const ProfessionalHomeScreen = () => {
  useCheckLogin();
  const token = useSelector(state => state.auth.userToken);
  const user = useSelector(state => state.auth.user);
  const userId = user?._id;
  const dispatch = useDispatch();

  const navigation = useNavigation();

  const openEditProfile = useCallback(() => {
    const targetUserId = user?._id || userId;

    if (!targetUserId) {
      Alert.alert(
        'Profile not available',
        'Please log in again and try once more.',
      );
      return;
    }

    navigation.navigate('EditProfileScreen', { userId: targetUserId });
  }, [navigation, user, userId]);

  const [banners, setBanners] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedTab, setSelectedTab] = useState('project');
  const [selectedCity, setSelectedCity] = useState('All Cities');
  const [cityPickerVisible, setCityPickerVisible] = useState(false);
  const [citySearch, setCitySearch] = useState('');
  const {
    cities: searchedCities,
    loading: citySearchLoading,
    error: citySearchError,
  } = useCitySearch(citySearch);
  const [projects, setProjects] = useState<any[]>([]);
  const [enquiries, setEnquiries] = useState<any[]>([]);
  const [profile, setProfile] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [filteredResults, setFilteredResults] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [plans, setPlans] = useState([]);

  const scrollRef = useRef(null);
  const [showScrollTop, setShowScrollTop] = useState(false);

  const flatListRef = useRef(null);

  useEffect(() => {
    if (!user || !user._id) {
      console.log('ProfessionalHomeScreen redirect check skipped:', {
        hasUser: !!user,
        userId: user?._id,
        token: !!token,
      });
      return;
    }

    const currentRoute = navigation.getCurrentRoute?.();
    const isHomeRoute = currentRoute?.name === 'Home';

    console.log('ProfessionalHomeScreen redirect check:', {
      userId: user._id,
      hasImage: !!user.image,
      currentRouteName: currentRoute?.name,
      isHomeRoute,
      navigationState: navigation?.getState?.(),
    });

    if (!user.image && isHomeRoute) {
      console.log('ProfessionalHomeScreen redirecting to EditProfileScreen:', {
        userId: user._id,
        routeName: currentRoute?.name,
      });
      navigation.replace('EditProfileScreen', { userId: user._id });
    }
  }, [navigation, user, token]);

  useEffect(() => {
    if (banners.length === 0) return;

    const interval = setInterval(() => {
      let nextIndex = currentIndex + 1;

      if (nextIndex >= banners.length) {
        nextIndex = 0;
      }

      flatListRef.current?.scrollToIndex({
        index: nextIndex,
        animated: true,
      });

      setCurrentIndex(nextIndex);
    }, 8000);

    return () => clearInterval(interval);
  }, [currentIndex, banners]);

  useEffect(() => {
    fetchPlans();
  }, []);

  const fetchPlans = async () => {
    try {
      const res = await ApiManager.getPlans(token);
      console.log(res, 'sunsfrrerereen');

      if (res?.data?.status === 'success') {
        console.log(res.data.data, 'Plansssssssss ddataaa');
        setPlans(res.data.data);
      }
    } catch (e) {
      console.log('Error fething plans', e);
    } finally {
    }
  };

  const fetchProfile = useCallback(async () => {
    try {
      const response = await ApiManager.getProfile(userId, token);

      if (response?.data?.status === 'success') {
        setProfile(response.data.data);
      }
    } catch (error) {
      console.log('Professional profile error', error);
    }
  }, [token, userId]);

  const fetchBanners = useCallback(async () => {
    try {
      const response = await ApiManager.getBanners(token);

      if (response?.data?.status === 'success') {
        const bannerData = response.data.data || [];
        bannerData.forEach((banner: any) => {
          if (banner?.image) {
            Image.prefetch(`${IMG_URL}${banner.image}`);
          }
        });
        setBanners(bannerData);
      }
    } catch (error) {
      console.log('Banner error', error);
    }
  }, [token]);

  useEffect(() => {
    if (!token) {
      return;
    }

    const loadHomeData = async () => {
      await fetchBanners();
      await fetchProfile();
    };

    loadHomeData();
  }, [fetchBanners, fetchProfile, token]);

  const handleSearch = text => {
    setSearchText(text);

    if (text.trim() === '') {
      setFilteredResults([]);
      setShowSuggestions(false);
      return;
    }

    const lowerText = text.toLowerCase();

    const projectResults = projects
      .filter(item => {
        return (
          item?.projectName?.toLowerCase()?.includes(lowerText) ||
          item?.plotAddress?.toLowerCase()?.includes(lowerText)
        );
      })
      .map(item => ({
        ...item,
        type: 'project',
      }));

    const enquiryResults = enquiries
      .filter(item => {
        return (
          item?.projectName?.toLowerCase()?.includes(lowerText) ||
          item?.plotAddress?.toLowerCase()?.includes(lowerText)
        );
      })
      .map(item => ({
        ...item,
        type: 'enquiry',
      }));

    setFilteredResults([...projectResults, ...enquiryResults]);
    setShowSuggestions(true);
  };

  const handleSuggestionPress = item => {
    console.log('Pressed item', item);

    setShowSuggestions(false);
    setSearchText('');

    setTimeout(() => {
      if (!profile?.user?.isSubscribed) {
        navigation.navigate('Subscription');
        return;
      }

      if (item.type === 'project') {
        navigation.navigate('CommonProjectDetails', {
          projectId: item._id,
        });
      } else {
        navigation.navigate('GeneralEnquiry', {
          projectId: item._id,
        });
      }
    }, 100);
  };

  const listData = selectedTab === 'project' ? projects : enquiries;
  const openCityPicker = () => {
    setCitySearch('');
    setCityPickerVisible(true);
  };
  const closeCityPicker = () => {
    setCityPickerVisible(false);
    setCitySearch('');
  };
  const filteredListData =
    selectedCity === 'All Cities'
      ? listData
      : listData.filter(
          item =>
            typeof item?.city === 'string' &&
            item.city.trim().toLowerCase() === selectedCity.toLowerCase(),
        );

  const renderProject = useCallback(
    ({ item }) => {
      return (
        <ProjectCard
          title={item.projectName}
          location={`${item?.plotAddress || ''}, ${item?.city || ''}, ${
            item?.pinCode || ''
          }`}
          image={
            item.image && item.image.length > 0
              ? `${IMG_URL}${item?.image?.[0]}`
              : null
          }
          selectedTab={selectedTab}
          item={item}
          time={moment(item.createdAt).fromNow()}
          appliedStatus={item.appliedStatus}
          planLength={plans.length}
        />
      );
    },
    [selectedTab],
  );

  useBackExit();

  const fetchProjects = useCallback(async () => {
    try {
      const response = await ApiManager.getProjectsForProfessional(
        userId,
        token,
      );

      if (response?.data?.status === 'success') {
        setProjects(response.data.data.projects || []);
        setEnquiries(response.data.data.enquiries || []);
        console.log('Projects for professional', response.data.data.projects);
      }
    } catch (error) {
      console.log('Project error', error);
    }
  }, [token, userId]);

  useFocusEffect(
    useCallback(() => {
      if (token) {
        fetchProjects();
      }
    }, [fetchProjects, token]),
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([fetchProjects(), fetchNotifications()]);
    } finally {
      setRefreshing(false);
    }
  };

  const fetchNotifications = async () => {
    if (!userId || !token) return;

    try {
      const response = await ApiManager.getNotifications(userId, token);
      if (response?.data?.status === 'success') {
        dispatch(setNotifications(response.data.data || []));
      }
    } catch (error) {
      console.log('Error refreshing notifications:', error);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        onScroll={event => {
          const offsetY = event.nativeEvent.contentOffset.y;

          if (offsetY > 400) {
            setShowScrollTop(true);
          } else {
            setShowScrollTop(false);
          }
        }}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[Colors.primary]}
            tintColor={Colors.primary}
          />
        }
      >
        {/* Search Bar */}
        <SearchHeader
          value={searchText}
          onChangeText={handleSearch}
          containerStyle={styles.searchHeader}
          onFocus={() => setShowSuggestions(true)}
          onProfilePress={() =>
            navigation.navigate('ProfessionalProfile', {
              userId: userId,
              isSelfProfile: true,
            })
          }
        />

        {/* Banner */}
        <View style={styles.banner}>
          <FlatList
            ref={flatListRef}
            data={banners}
            horizontal
            pagingEnabled
            initialNumToRender={Math.max(banners.length, 1)}
            windowSize={Math.max(banners.length, 1)}
            removeClippedSubviews={false}
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item: any) => item._id}
            ListEmptyComponent={
              <Image
                source={require('../../assets/pngs/BannerPlaceholder.png')}
                style={styles.bannerImage}
                resizeMode="cover"
              />
            }
            onMomentumScrollEnd={e => {
              const index = Math.round(
                e.nativeEvent.contentOffset.x / WIDTH(100),
              );
              setCurrentIndex(index);
            }}
            renderItem={({ item }: any) => (
              <>
                <LoadingImage
                  source={{
                    uri: `${IMG_URL}${item?.image}`,
                    cache: 'force-cache',
                  }}
                  placeholderSource={require('../../assets/pngs/BannerPlaceholder.png')}
                  placeholderStyle={{ width: '100%', height: '100%' }}
                  placeholderResizeMode="cover"
                  showLoader={false}
                  style={[
                    styles.bannerImage,
                    { backgroundColor: 'transparent' },
                  ]}
                  resizeMode="cover"
                />
              </>
            )}
          />

          {showSuggestions && searchText.length > 0 && (
            <View style={styles.suggestionContainer}>
              <View>
                {filteredResults.length > 0 ? (
                  filteredResults.slice(0, 5).map(item => (
                    <TouchableOpacity
                      key={item._id}
                      style={styles.suggestionCard}
                      onPress={() => handleSuggestionPress(item)}
                    >
                      <Text style={styles.suggestionTitle}>
                        {item.projectName}
                      </Text>

                      <Text style={styles.suggestionLocation}>
                        {item.plotAddress}
                      </Text>
                    </TouchableOpacity>
                  ))
                ) : (
                  <Text style={styles.noResultText}>No Results Found</Text>
                )}
              </View>
            </View>
          )}

          <View style={styles.dotContainer}>
            {banners?.map((_, index) => (
              <View
                key={index}
                style={[styles.dot, currentIndex === index && styles.activeDot]}
              />
            ))}
          </View>
        </View>

        {/* Tabs */}
        <ToggleTabs selectedTab={selectedTab} setSelectedTab={setSelectedTab} />

        <View style={styles.listHeader}>
          <Text style={styles.listTitle}>
            {selectedTab === 'project' ? 'Projects' : 'General Enquiry'}
          </Text>
          <TouchableOpacity
            style={styles.cityPicker}
            onPress={openCityPicker}
            activeOpacity={0.75}
          >
            <LocationIcon width={15} height={15} />
            <Text style={styles.cityPickerText}>{selectedCity}</Text>
            <DownArrow width={12} height={12} />
          </TouchableOpacity>
        </View>

        {/* List */}
        <FlatList
          data={filteredListData}
          keyExtractor={item => item._id}
          scrollEnabled={false}
          renderItem={renderProject}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Image
                source={require('../../assets/3.png')}
                style={styles.emptyImage}
                resizeMode="contain"
              />
            </View>
          }
        />
      </ScrollView>

      <Modal
        visible={cityPickerVisible}
        transparent
        animationType="fade"
        onRequestClose={closeCityPicker}
      >
        <View style={styles.cityModalOverlay}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={closeCityPicker}
          />
          <View style={styles.cityModal}>
            <Text style={styles.cityModalTitle}>Select City</Text>
            <TextInput
              style={styles.citySearchInput}
              value={citySearch}
              onChangeText={setCitySearch}
              placeholder="Search cities"
              placeholderTextColor="#888"
              autoCapitalize="words"
              autoCorrect={false}
              returnKeyType="search"
            />
            {citySearchLoading && (
              <ActivityIndicator
                style={styles.citySearchIndicator}
                size="small"
                color={Colors.primary}
              />
            )}
            {!!citySearchError && (
              <Text style={styles.citySearchMessage}>{citySearchError}</Text>
            )}
            <ScrollView
              style={styles.cityOptions}
              showsVerticalScrollIndicator={false}
            >
              <TouchableOpacity
                style={[
                  styles.cityOption,
                  selectedCity === 'All Cities' && styles.selectedCityOption,
                ]}
                onPress={() => {
                  setSelectedCity('All Cities');
                  closeCityPicker();
                }}
              >
                <Text
                  style={[
                    styles.cityOptionText,
                    selectedCity === 'All Cities' &&
                      styles.selectedCityOptionText,
                  ]}
                >
                  All Cities
                </Text>
              </TouchableOpacity>
              {citySearch.trim().length >= 2 &&
                !citySearchLoading &&
                !citySearchError &&
                searchedCities.length === 0 && (
                  <>
                    <Text style={styles.citySearchMessage}>Data not found</Text>
                    <TouchableOpacity
                      style={styles.cityOption}
                      onPress={() => {
                        setSelectedCity(citySearch.trim());
                        closeCityPicker();
                      }}
                    >
                      <Text style={styles.cityOptionText}>
                        Use "{citySearch.trim()}"
                      </Text>
                    </TouchableOpacity>
                  </>
                )}
              {searchedCities.map(city => (
                <TouchableOpacity
                  key={city}
                  style={[
                    styles.cityOption,
                    city === selectedCity && styles.selectedCityOption,
                  ]}
                  onPress={() => {
                    setSelectedCity(city);
                    closeCityPicker();
                  }}
                >
                  <Text
                    style={[
                      styles.cityOptionText,
                      city === selectedCity && styles.selectedCityOptionText,
                    ]}
                  >
                    {city}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {showScrollTop && (
        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.scrollTopButton}
          onPress={() => {
            scrollRef.current?.scrollTo({
              y: 0,
              animated: true,
            });
          }}
        >
          <Text style={styles.scrollTopText}>Scroll to Top</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

export default ProfessionalHomeScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },

  banner: {
    height: 360,
    width: WIDTH(100),
    position: 'relative',
  },

  bannerImage: {
    width: WIDTH(100),
    height: 360,
  },

  bannerTextContainer: {
    position: 'absolute',
    top: 200,
    left: 20,
    zIndex: 10,
  },

  bannerSmall: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '400',
    fontFamily: FONT.POPPINS_REGULAR,
  },

  bannerTitle: {
    color: '#FFFFFF',
    fontSize: 26,
    fontFamily: FONT.POPPINS_BOLD,
  },

  dotContainer: {
    position: 'absolute',
    bottom: 15,
    alignSelf: 'center',
    flexDirection: 'row',
  },

  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFF',
    marginHorizontal: 4,
  },

  activeDot: {
    backgroundColor: Colors.primary,
  },

  searchHeader: {
    position: 'absolute',
    top: 65,
    left: 0,
    right: 0,
    zIndex: 20,
  },
  suggestionContainer: {
    position: 'absolute',
    top: 110,
    left: 15,
    right: 15,

    backgroundColor: 'rgba(255,255,255,0.96)',

    borderRadius: 14,
    zIndex: 999,

    maxHeight: 250,

    elevation: 8,

    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.15,
    shadowRadius: 6,

    overflow: 'hidden',
  },

  suggestionItem: {
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
    fontSize: FONTSIZE(14),
    color: 'black',
  },

  noResultText: {
    textAlign: 'center',
    fontSize: 14,
    padding: 15,
    color: 'grey',
  },
  suggestionCard: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
  },

  suggestionTitle: {
    fontFamily: FONT.POPPINS_MEDIUM,
    fontSize: 14,
    color: 'black',
  },

  suggestionLocation: {
    marginTop: 1,
    fontFamily: FONT.POPPINS_REGULAR,
    fontSize: 12,
    color: 'grey',
  },

  scrollTopButton: {
    position: 'absolute',
    bottom: 25,
    alignSelf: 'center',

    backgroundColor: 'rgba(78, 77, 77, 0.78)',

    paddingHorizontal: 18,
    height: 42,
    borderRadius: 25,

    justifyContent: 'center',
    alignItems: 'center',

    elevation: 8,

    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.25,
    shadowRadius: 6,
  },

  scrollTopText: {
    color: '#fff',
    fontSize: 13,
    fontFamily: FONT.POPPINS_MEDIUM,
  },
  emptyContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    //marginTop: 10,
  },

  emptyImage: {
    width: WIDTH(96),
    height: HEIGHT(25),
  },

  emptyText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
    fontFamily: FONT.POPPINS_MEDIUM,
  },
  listHeader: {
    marginHorizontal: WIDTH(4),
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  listTitle: {
    fontSize: 16,
    fontFamily: FONT.POPPINS_SEMIBOLD,
    color: '#222',
  },
  cityPicker: {
    minWidth: 132,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#B9DEC7',
    backgroundColor: '#F2FAF4',
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  cityPickerText: {
    color: '#222',
    fontFamily: FONT.POPPINS_MEDIUM,
    fontSize: 13,
  },
  cityModalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  cityModal: {
    width: '84%',
    maxHeight: '70%',
    borderRadius: 16,
    padding: 18,
    backgroundColor: '#FFFFFF',
    elevation: 8,
  },
  cityModalTitle: {
    marginBottom: 10,
    color: '#222',
    fontSize: 17,
    fontFamily: FONT.POPPINS_SEMIBOLD,
  },
  citySearchInput: {
    height: 44,
    marginBottom: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#DDDDDD',
    borderRadius: 8,
    color: '#333',
    fontFamily: FONT.POPPINS_REGULAR,
  },
  citySearchIndicator: {
    marginBottom: 10,
  },
  citySearchMessage: {
    paddingVertical: 8,
    color: '#777',
    fontSize: 13,
    fontFamily: FONT.POPPINS_REGULAR,
  },
  cityOptions: {
    flexGrow: 0,
  },
  cityOption: {
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  selectedCityOption: {
    backgroundColor: '#F2FAF4',
  },
  cityOptionText: {
    color: '#333',
    fontSize: 14,
    fontFamily: FONT.POPPINS_REGULAR,
  },
  selectedCityOptionText: {
    color: Colors.primary,
    fontFamily: FONT.POPPINS_SEMIBOLD,
  },
});
